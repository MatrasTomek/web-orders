import { EditCustomerModalComponent } from './edit-customer-modal.component';

describe('EditCustomerModalComponent', () => {
	it('saves a customer without an email and a phone, which Firestore would reject as undefined', () => {
		const dispatch = jasmine.createSpy('dispatch');
		const component = new EditCustomerModalComponent({ toggleModal: () => undefined } as any, { dispatch } as any);
		const customer = { id: '1', name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890' };
		component.activeCustomer = customer;
		component.ngOnChanges();

		expect(component.editCustomerForm.valid).toBeTrue();
		component.editCustomer();
		expect(dispatch.calls.mostRecent().args[0].customer).toEqual({ ...customer, email: '', phone: '' });
	});
});
