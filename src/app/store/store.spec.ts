import { Action } from '@ngrx/store';
import { of, Subject } from 'rxjs';
import { SettingsService } from '../services/settings.service';
import { patchCustomer, patchCustomerFailure } from './actions/customer.actions';
import { patchOrder, patchOrderFailure, patchOrderSuccess } from './actions/order.actions';
import { loadSettings, loadSettingsSuccess, saveSettings, saveSettingsFailure } from './actions/settings.actions';
import { OrderEffects } from './effects/order.effects';
import { SettingsEffects } from './effects/settings.effects';
import { customerReducer } from './reducers/customer.reducer';
import { orderReducer } from './reducers/order.reducer';
import { settingsReducer } from './reducers/settings.reducer';

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('patching records', () => {
	const path = 'orderDetails.loadPlace';
	const orders = [
		{ id: '1', orderDetails: { loadPlace: 'A', goods: 'X' } },
		{ id: '2', orderDetails: { loadPlace: 'B' } },
	] as any[];
	const state = { orders, error: null, loading: false };
	const edit = { orderId: '1', changes: { [path]: 'C' }, previous: { [path]: 'A' } };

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

	it('keeps a newer edit of the same field when an older one fails', () => {
		const newer = { orderId: '1', changes: { [path]: 'D' }, previous: { [path]: 'C' } };
		const result = [patchOrder(edit), patchOrder(newer), patchOrderFailure({ ...edit, error: 'no' })].reduce<any>(orderReducer, state);
		expect(result.orders[0].orderDetails.loadPlace).toBe('D');
	});

	it('works the same for customers', () => {
		const customers = { customers: [{ id: '1', name: 'A' }] as any[], error: null, loading: false };
		const change = { customerId: '1', changes: { name: 'B' }, previous: { name: 'A' } };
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
		expect(emitted).toEqual([patchOrderFailure({ ...edit, error: 'no' }), patchOrderSuccess({ orderId: '1' })]);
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
