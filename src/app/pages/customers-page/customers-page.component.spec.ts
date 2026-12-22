import { of } from 'rxjs';
import { patchCustomer } from 'src/app/store/actions/customer.actions';
import { CustomersPageComponent } from './customers-page.component';

describe('CustomersPageComponent', () => {
	const customer = { id: '1', name: 'Firma', adress: 'Adres', vat: 'PL1234567890' };
	let component: CustomersPageComponent;
	let store: { select: () => unknown; dispatch: jasmine.Spy };

	beforeEach(() => {
		store = { select: () => of([customer]), dispatch: jasmine.createSpy('dispatch') };
		component = new CustomersPageComponent({ toggleModal: () => {} } as any, store as any);
		component.ngOnInit();
	});

	const column = (field: string) => component.columns.find((item) => item.field === field)!;

	it('saves only the edited field', () => {
		component.saveCell(component.customersList[0], column('phone'), '600700800');
		expect(store.dispatch).toHaveBeenCalledOnceWith(patchCustomer({ customerId: '1', changes: { phone: '600700800' } }));
	});

	it('gives the modal a new object each time, so that it shows values edited in the table', () => {
		const event = new Event('click');
		component.editCustomer(event, component.customersList[0]);
		const first = component.activeCustomer;
		component.editCustomer(event, component.customersList[0]);
		expect(component.activeCustomer).not.toBe(first);
		expect(component.activeCustomer).toEqual(customer);
	});

	it('uses the rules of the customer form', () => {
		expect(column('name').validator('')).not.toBeNull();
		expect(column('vat').validator('123')).not.toBeNull();
		expect(column('email').validator('zly')).not.toBeNull();
		expect(column('email').validator('')).toBeNull();
		expect(column('phone').validator('')).toBeNull();
		expect(column('phone').validator('600700800')).toBeNull();
	});
});
