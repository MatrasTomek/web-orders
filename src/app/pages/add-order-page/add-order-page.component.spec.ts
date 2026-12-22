import { fakeAsync, tick } from '@angular/core/testing';
import { Action } from '@ngrx/store';
import { firstValueFrom, of, Subject } from 'rxjs';
import { addOrder, addOrderFailure, addOrderSuccess, editOrder, editOrderFailure } from 'src/app/store/actions/order.actions';
import { AddOrderPageComponent } from './add-order-page.component';

describe('AddOrderPageComponent', () => {
	const loadDate = new Date(2026, 4, 12, 8, 30).getTime();
	const unloadDate = new Date(2026, 4, 14, 16, 0).getTime();
	const client = { id: 'c1', name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890' };
	let customers: object[];
	let reserveOrderNumber: jasmine.Spy;
	let dispatch: jasmine.Spy;
	let navigate: jasmine.Spy;
	let actions$: Subject<Action>;

	beforeEach(() => {
		customers = [];
		reserveOrderNumber = jasmine.createSpy('reserveOrderNumber').and.resolveTo('10/MAJ/2026');
		navigate = jasmine.createSpy('navigate');
		actions$ = new Subject();
	});

	// Ends the wait for the server, together with its timer.
	afterEach(() => {
		actions$.next(addOrderFailure({ error: 'end', order: { orderNumber: '10/MAJ/2026' } as any }));
		actions$.next(editOrderFailure({ error: 'end', orderId: '1' }));
	});

	function open(orderDetails: object, orderNumber = '7/MAJ/2026', id: string | null = '1'): AddOrderPageComponent {
		dispatch = jasmine.createSpy('dispatch');
		const params = {
			...(id && { id }),
			orderNumber,
			clientDetails: JSON.stringify(client),
			orderDetails: JSON.stringify(orderDetails),
			conditions: '{}',
		};
		const component = new AddOrderPageComponent(
			{} as any,
			{ reserveOrderNumber } as any,
			{ queryParams: of(params) } as any,
			{ navigate } as any,
			{ dispatch, select: () => of(customers) } as any,
			actions$ as any,
		);
		component.ngOnInit();
		return component;
	}

	it('saves an existing order without picking its dates again', async () => {
		await open({ loadDate, unloadDate }).acceptAllForm();

		const { orderId, order } = dispatch.calls.mostRecent().args[0] as ReturnType<typeof editOrder>;
		expect(orderId).toBe('1');
		expect(reserveOrderNumber).not.toHaveBeenCalled();
		expect(order.orderNumber).toBe('7/MAJ/2026');
		expect(order.orderDetails.loadDate as unknown).toBe(loadDate);
		expect(order.orderDetails.unloadDate as unknown).toBe(unloadDate);
	});

	it('numbers an existing order that has no number yet', async () => {
		await open({ loadDate, unloadDate }, '').acceptAllForm();
		expect(dispatch.calls.mostRecent().args[0].order.orderNumber).toBe('10/MAJ/2026');
	});

	it('keeps the customer of the order selectable after their data was changed', async () => {
		const changed = { ...client, adress: 'Kraków' };
		customers = [changed];
		expect(await firstValueFrom(open({ loadDate, unloadDate }).clientOptions$)).toEqual([client, changed]);
		customers = [{ ...client }];
		expect(await firstValueFrom(open({ loadDate, unloadDate }).clientOptions$)).toEqual([client]);
	});

	it('copies an order with the current data of its customer', () => {
		const changed = { ...client, adress: 'Kraków' };
		customers = [changed];
		const component = open({ loadDate, unloadDate }, '', null);
		expect(component.selectedCustomer).toEqual(changed);
		expect(component.selectedCarrier).toBeNull();
	});

	it('reserves a number of the loading date when a new order is saved', async () => {
		await open({ loadDate, unloadDate }, '', null).acceptAllForm();
		expect(reserveOrderNumber).toHaveBeenCalledOnceWith(new Date(loadDate));
		expect(dispatch.calls.mostRecent().args[0].Order.orderNumber).toBe('10/MAJ/2026');
	});

	it('does not save an order when its number cannot be determined, and lets the user try again', async () => {
		spyOn(console, 'error');
		reserveOrderNumber.and.rejectWith(new Error('offline'));
		const component = open({ loadDate, unloadDate }, '', null);
		dispatch.calls.reset();
		await component.acceptAllForm();
		expect(dispatch).not.toHaveBeenCalled();
		expect(component.alertMsg).toContain('nie zostało zapisane');

		reserveOrderNumber.and.resolveTo('10/MAJ/2026');
		await component.acceptAllForm();
		expect(dispatch.calls.mostRecent().args[0].Order.orderNumber).toBe('10/MAJ/2026');
	});

	it('saves an order once when it is submitted twice', async () => {
		const component = open({ loadDate, unloadDate }, '', null);
		dispatch.calls.reset();
		await Promise.all([component.acceptAllForm(), component.acceptAllForm()]);
		expect(dispatch).toHaveBeenCalledTimes(1);
	});

	it('does not touch another order opened while the number is being read', async () => {
		const component = open({ loadDate, unloadDate }, '', null);
		const saving = component.acceptAllForm();
		component.orderEditData = { id: 'other', orderNumber: '3/MAJ/2026' };
		await saving;
		const action = dispatch.calls.mostRecent().args[0];
		expect(action.type).toBe(addOrder.type);
		expect(action.Order.id).toBeUndefined();
		expect(action.Order.orderNumber).toBe('10/MAJ/2026');
	});

	it('saves the order, but does not change the page, when the user has already left', async () => {
		const component = open({ loadDate, unloadDate }, '', null);
		const saving = component.acceptAllForm();
		component.ngOnDestroy();
		await saving;
		expect(dispatch.calls.mostRecent().args[0].type).toBe(addOrder.type);
		actions$.next(addOrderSuccess({ order: { orderNumber: '10/MAJ/2026' } as any }));
		expect(navigate).not.toHaveBeenCalled();
	});

	it('reports a missing number through the application when the user has already left', async () => {
		spyOn(console, 'error');
		reserveOrderNumber.and.rejectWith(new Error('offline'));
		const component = open({ loadDate, unloadDate }, '', null);
		const saving = component.acceptAllForm();
		component.ngOnDestroy();
		await saving;
		expect(dispatch.calls.mostRecent().args[0].type).toBe(addOrderFailure.type);
	});

	it('goes to the list only after the server has saved the order', async () => {
		await open({ loadDate, unloadDate }, '', null).acceptAllForm();
		actions$.next(addOrderSuccess({ order: { orderNumber: '9/MAJ/2026' } as any }));
		expect(navigate).not.toHaveBeenCalled();
		actions$.next(addOrderSuccess({ order: { orderNumber: '10/MAJ/2026' } as any }));
		expect(navigate).toHaveBeenCalledOnceWith(['/orders']);
	});

	it('keeps the form when the server refuses the order', async () => {
		const component = open({ loadDate, unloadDate }, '', null);
		await component.acceptAllForm();
		actions$.next(addOrderFailure({ error: 'denied', order: { orderNumber: '10/MAJ/2026' } as any }));
		expect(navigate).not.toHaveBeenCalled();
		expect(component.inSubmission).toBeFalse();
		expect(component.isWaiting).toBeFalse();
		expect(component.orderForm.value.loadDate).toEqual(new Date(loadDate));
	});

	it('does not cover the page forever without a connection, but does not allow a second copy either', fakeAsync(() => {
		const component = open({ loadDate, unloadDate });
		component.acceptAllForm();
		tick(15000);
		expect(component.isWaiting).toBeFalse();
		expect(component.inSubmission).toBeTrue();
		expect(component.alertMsg).toContain('gdy wróci połączenie');
	}));

	it('asks for the date again when the stored one cannot be read', () => {
		expect(open({ loadDate: 'kiedyś', unloadDate }).loadDate.valid).toBeFalse();
	});
});
