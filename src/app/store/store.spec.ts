import { Action } from '@ngrx/store';
import { of, Subject } from 'rxjs';
import { SettingsService } from '../services/settings.service';
import { patchCustomer, patchCustomerFailure } from './actions/customer.actions';
import { editOrderSuccess, patchOrder, patchOrderFailure, patchOrderSuccess } from './actions/order.actions';
import { loadSettings, loadSettingsSuccess, saveSettings, saveSettingsFailure } from './actions/settings.actions';
import { OrderEffects } from './effects/order.effects';
import { SettingsEffects } from './effects/settings.effects';
import { customerReducer } from './reducers/customer.reducer';
import { orderReducer, OrderState } from './reducers/order.reducer';
import { settingsReducer } from './reducers/settings.reducer';

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('patching records', () => {
	const path = 'orderDetails.loadPlace';
	const orders = [
		{ id: '1', orderDetails: { loadPlace: 'A', goods: 'X' } },
		{ id: '2', orderDetails: { loadPlace: 'B' } },
	] as any[];
	const state = { orders, pending: {}, error: null, loading: false };
	const edit = { orderId: '1', changes: { [path]: 'C' } };

	it('applies the change at once to the right order only', () => {
		const result = orderReducer(state, patchOrder(edit)).orders;
		expect(result[0].orderDetails as any).toEqual({ loadPlace: 'C', goods: 'X' });
		expect(result[1]).toBe(orders[1]);
	});

	it('restores the previous value when saving fails', () => {
		const result = orderReducer(orderReducer(state, patchOrder(edit)), patchOrderFailure({ ...edit, error: 'no' }));
		expect(result.orders).toEqual(orders);
		expect(result.error).toBe('no');
	});

	const second = { orderId: '1', changes: { [path]: 'D' } };
	const ok = (edited: typeof edit) => patchOrderSuccess(edited);
	const failed = (edited: { orderId: string; changes: object }) => patchOrderFailure({ ...edited, changes: { ...edited.changes }, error: 'no' });
	const placeAfter = (...actions: Action[]) =>
		(actions.reduce<any>(orderReducer, state) as OrderState).orders[0].orderDetails.loadPlace;

	it('ends on the last confirmed value when edits of one field overlap', () => {
		const both = [patchOrder(edit), patchOrder(second)];
		expect(placeAfter(...both, failed(edit))).toBe('D');
		expect(placeAfter(...both, failed(edit), ok(second))).toBe('D');
		expect(placeAfter(...both, ok(edit), failed(second))).toBe('C');
		expect(placeAfter(...both, failed(second), ok(edit))).toBe('C');
		expect(placeAfter(...both, failed(edit), failed(second))).toBe('A');
	});

	it('removes a field that did not exist before a failed edit', () => {
		const added = { orderId: '1', changes: { 'conditions.adrDetails': 'x' } };
		const withConditions = { ...state, orders: [{ id: '1', conditions: {} }] as any[] };
		const result = orderReducer(orderReducer(withConditions, patchOrder(added)), failed(added));
		expect('adrDetails' in result.orders[0].conditions).toBeFalse();
	});

	it('keeps a cell edited while the whole order was being saved', () => {
		const saved = editOrderSuccess({ orderId: '1', order: { id: '1', orderDetails: { loadPlace: 'A', goods: 'Y' } } as any });
		const result = [patchOrder(edit), saved].reduce<any>(orderReducer, state).orders[0].orderDetails;
		expect(result).toEqual({ loadPlace: 'C', goods: 'Y' });
		expect(placeAfter(patchOrder(edit), saved, failed(edit))).toBe('A');
	});

	it('keeps fields the order form does not send', () => {
		const withDocument = { ...state, orders: [{ ...orders[0], documentUrl: 'url' }] };
		const saved = editOrderSuccess({ orderId: '1', order: { id: '1', orderDetails: {} } as any });
		expect(orderReducer(withDocument, saved).orders[0].documentUrl).toBe('url');
	});

	it('works the same for customers', () => {
		const customers = { customers: [{ id: '1', name: 'A' }] as any[], pending: {}, error: null, loading: false };
		const change = { customerId: '1', changes: { name: 'B' } };
		const patched = customerReducer(customers, patchCustomer(change));
		expect(patched.customers[0].name).toBe('B');
		expect(customerReducer(patched, patchCustomerFailure({ ...change, error: 'no' })).customers[0].name).toBe('A');
	});

	it('keeps saving after a failure', async () => {
		const actions$ = new Subject<Action>();
		const service = jasmine.createSpyObj('OrderService', ['patchOrder']);
		service.patchOrder.and.returnValues(Promise.reject(new Error('no')), Promise.resolve());
		const emitted: Action[] = [];
		new OrderEffects(actions$ as any, service).patchOrder$.subscribe((action) => emitted.push(action));

		actions$.next(patchOrder(edit));
		await flush();
		actions$.next(patchOrder(edit));
		await flush();

		expect(service.patchOrder).toHaveBeenCalledWith('1', edit.changes);
		expect(emitted).toEqual([patchOrderFailure({ ...edit, error: 'no' }), patchOrderSuccess(edit)]);
	});
});

describe('settings', () => {
	it('forgets the percent of the previous user while loading', () => {
		const loaded = settingsReducer(undefined, loadSettingsSuccess({ marginPercent: 7 }));
		expect(loaded.marginPercent).toBe(7);
		expect(settingsReducer(loaded, loadSettings()).marginPercent).toBeNull();
	});

	it('keeps the old percent when saving fails', async () => {
		const service = { saveMarginPercent: () => Promise.reject(new Error('denied')) } as any;
		const emitted: Action[] = [];
		new SettingsEffects(of(saveSettings({ marginPercent: 9 })) as any, service).saveSettings$.subscribe((a) => emitted.push(a));
		await flush();
		expect(emitted).toEqual([saveSettingsFailure({ error: 'denied' })]);
		const loaded = settingsReducer(undefined, loadSettingsSuccess({ marginPercent: 7 }));
		expect(settingsReducer(loaded, saveSettingsFailure({ error: 'denied' })).marginPercent).toBe(7);
	});

	it('reads and merges the percent in the document of the logged-in user', async () => {
		const doc = jasmine.createSpyObj('doc', ['get', 'set']);
		doc.get.and.returnValue(of({ data: () => undefined }));
		doc.set.and.resolveTo();
		const users = { doc: jasmine.createSpy('doc').and.returnValue(doc) };
		const service = new SettingsService({ user: of({ uid: 'u1' }) } as any, { collection: () => users } as any);

		expect(await service.getMarginPercent()).toBe(0);
		await service.saveMarginPercent(5);
		expect(users.doc).toHaveBeenCalledWith('u1');
		expect(doc.set).toHaveBeenCalledWith({ marginPercent: 5 }, { merge: true });
	});
});
