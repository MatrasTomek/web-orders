import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { OrderNumberGeneratorService } from 'src/app/services/order-number-generator.service';
import { addOrder, editOrder } from 'src/app/store/actions/order.actions';
import { AddOrderPageComponent } from './add-order-page.component';

describe('AddOrderPageComponent', () => {
	const loadDate = new Date(2026, 4, 12, 8, 30).getTime();
	const unloadDate = new Date(2026, 4, 14, 16, 0).getTime();
	const client = { id: 'c1', name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890' };
	let customers: object[];
	let numbers$: Observable<string[]>;
	let dispatch: jasmine.Spy;
	let navigate: jasmine.Spy;

	beforeEach(() => {
		customers = [];
		numbers$ = of([]);
		navigate = jasmine.createSpy('navigate');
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
			{ getOrderNumbers: () => numbers$ } as any,
			{ queryParams: of(params) } as any,
			{ navigate } as any,
			new OrderNumberGeneratorService(),
			{ dispatch, select: () => of(customers) } as any,
		);
		component.ngOnInit();
		return component;
	}

	it('saves an existing order without picking its dates again', async () => {
		await open({ loadDate, unloadDate }).acceptAllForm();

		const { orderId, order } = dispatch.calls.mostRecent().args[0] as ReturnType<typeof editOrder>;
		expect(orderId).toBe('1');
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

	it('reads the used numbers when a new order is saved', async () => {
		numbers$ = of(['10/MAJ/2026', '14/MAJ/2026']);
		await open({ loadDate, unloadDate }, '', null).acceptAllForm();
		expect(dispatch.calls.mostRecent().args[0].Order.orderNumber).toBe('15/MAJ/2026');
	});

	it('does not save an order when its number cannot be determined, and lets the user try again', async () => {
		spyOn(console, 'error');
		numbers$ = throwError(() => new Error('offline'));
		const component = open({ loadDate, unloadDate }, '', null);
		dispatch.calls.reset();
		await component.acceptAllForm();
		expect(dispatch).not.toHaveBeenCalled();
		expect(component.alertMsg).toContain('nie zostało zapisane');

		numbers$ = of([]);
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
		expect(navigate).not.toHaveBeenCalled();
	});

	it('asks for the date again when the stored one cannot be read', () => {
		expect(open({ loadDate: 'kiedyś', unloadDate }).loadDate.valid).toBeFalse();
	});
});
