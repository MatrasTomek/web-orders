import { of, Subject } from 'rxjs';
import { addCustomerFailure, addCustomerSuccess } from '../store/actions/customer.actions';
import { AddCustomerModalComponent } from './add-customer-modal.component';

describe('AddCustomerModalComponent', () => {
	const customer = { name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890', email: '', phone: '' };

	function submit(existing: object[]) {
		const dispatch = jasmine.createSpy('dispatch');
		const modal = { toggleModal: jasmine.createSpy('toggleModal'), isModalOpen: () => true };
		const actions$ = new Subject<any>();
		const component = new AddCustomerModalComponent(modal as any, { dispatch, select: () => of(existing) } as any, actions$ as any);
		component.customerForm.setValue(customer);
		component.addCustomer();
		return { component, dispatch, modal, actions$ };
	}

	it('closes after the server has saved the customer', () => {
		const { dispatch, modal, actions$ } = submit([]);
		expect(dispatch.calls.mostRecent().args[0].customer).toEqual(customer);
		expect(modal.toggleModal).not.toHaveBeenCalled();
		actions$.next(addCustomerSuccess({ customer }));
		expect(modal.toggleModal).toHaveBeenCalledOnceWith('addCustomer');
	});

	it('stays open with the data when the server refuses', () => {
		const { component, modal, actions$ } = submit([]);
		actions$.next(addCustomerFailure({ error: 'denied', customer }));
		expect(modal.toggleModal).not.toHaveBeenCalled();
		expect(component.inSubmission).toBeFalse();
		expect(component.customerForm.value.name).toBe('OMEGA');
	});

	it('does not add a second customer with the same VAT number', () => {
		const { component, dispatch, modal } = submit([{ vat: ' PL1234567890 ' }]);
		expect(dispatch).not.toHaveBeenCalled();
		expect(modal.toggleModal).not.toHaveBeenCalled();
		expect(component.alertMsg).toContain('już istnieje');
	});
});
