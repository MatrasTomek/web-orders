import { firstValueFrom, of } from 'rxjs';
import { OrderNumberGeneratorService } from 'src/app/services/order-number-generator.service';
import { editOrder } from 'src/app/store/actions/order.actions';
import { AddOrderPageComponent } from './add-order-page.component';

describe('AddOrderPageComponent', () => {
	const loadDate = new Date(2026, 4, 12, 8, 30).getTime();
	const unloadDate = new Date(2026, 4, 14, 16, 0).getTime();
	const client = { id: 'c1', name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890' };
	let customers: object[];
	let dispatch: jasmine.Spy;

	beforeEach(() => (customers = []));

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
			{} as any,
			{ queryParams: of(params) } as any,
			{ navigate: () => undefined } as any,
			new OrderNumberGeneratorService(),
			{ dispatch, select: () => of(customers) } as any,
		);
		component.ngOnInit();
		return component;
	}

	it('saves an existing order without picking its dates again', () => {
		open({ loadDate, unloadDate }).acceptAllForm();

		const { orderId, order } = dispatch.calls.mostRecent().args[0] as ReturnType<typeof editOrder>;
		expect(orderId).toBe('1');
		expect(order.orderNumber).toBe('7/MAJ/2026');
		expect(order.orderDetails.loadDate as unknown).toBe(loadDate);
		expect(order.orderDetails.unloadDate as unknown).toBe(unloadDate);
	});

	it('numbers an existing order that has no number yet', () => {
		open({ loadDate, unloadDate }, '').acceptAllForm();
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

	it('counts orders separately for every year of loading', () => {
		customers = ['10/GRU/2026', '11/GRU/2026', '10/STY/2027', undefined].map((orderNumber) => ({ orderNumber }));
		const numberFor = (date: Date) => {
			open({ loadDate: date.getTime(), unloadDate: date.getTime() }, '').acceptAllForm();
			return dispatch.calls.mostRecent().args[0].order.orderNumber;
		};
		expect(numberFor(new Date(2026, 11, 31))).toBe('12/GRU/2026');
		expect(numberFor(new Date(2027, 0, 4))).toBe('11/STY/2027');
		expect(numberFor(new Date(2028, 0, 3))).toBe('10/STY/2028');
	});

	it('asks for the date again when the stored one cannot be read', () => {
		expect(open({ loadDate: 'kiedyś', unloadDate }).loadDate.valid).toBeFalse();
	});
});
