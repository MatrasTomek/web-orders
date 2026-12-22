import { of } from 'rxjs';
import { loadCustomers } from 'src/app/store/actions/customer.actions';
import { loadOrders } from 'src/app/store/actions/order.actions';
import { StartPageComponent } from './start-page.component';

describe('StartPageComponent', () => {
	it('loads customers and orders', () => {
		const dispatch = jasmine.createSpy('dispatch');
		new StartPageComponent({} as any, {} as any, { dispatch, select: () => of([]) } as any).ngOnInit();
		expect(dispatch.calls.allArgs()).toEqual([[loadCustomers()], [loadOrders()]]);
	});
});
