import { of } from 'rxjs';
import { OrderNumberGeneratorService } from 'src/app/services/order-number-generator.service';
import { editOrder } from 'src/app/store/actions/order.actions';
import { AddOrderPageComponent } from './add-order-page.component';

describe('AddOrderPageComponent', () => {
	const loadDate = new Date(2026, 4, 12, 8, 30).getTime();
	const unloadDate = new Date(2026, 4, 14, 16, 0).getTime();
	let dispatch: jasmine.Spy;

	function open(orderDetails: object, orderNumber = '7/MAJ/2026'): AddOrderPageComponent {
		dispatch = jasmine.createSpy('dispatch');
		const params = { id: '1', orderNumber, orderDetails: JSON.stringify(orderDetails), conditions: '{}' };
		const component = new AddOrderPageComponent(
			{} as any,
			{} as any,
			{ queryParams: of(params) } as any,
			{ navigate: () => undefined } as any,
			new OrderNumberGeneratorService(),
			{ dispatch, select: () => of([{}]) } as any,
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

	it('asks for the date again when the stored one cannot be read', () => {
		expect(open({ loadDate: 'kiedyś', unloadDate }).loadDate.valid).toBeFalse();
	});
});
