import { Subject } from 'rxjs';
import { editCustomerFailure, editCustomerSuccess } from '../store/actions/customer.actions';
import { EditCustomerModalComponent } from './edit-customer-modal.component';

describe('EditCustomerModalComponent', () => {
	const customer = { id: '1', name: 'OMEGA', adress: 'Tarnów', vat: 'PL1234567890' };
	let actions$: Subject<any>;
	let dispatch: jasmine.Spy;
	let toggleModal: jasmine.Spy;
	let component: EditCustomerModalComponent;

	beforeEach(() => {
		actions$ = new Subject();
		dispatch = jasmine.createSpy('dispatch');
		toggleModal = jasmine.createSpy('toggleModal');
		component = new EditCustomerModalComponent({ toggleModal, isModalOpen: () => true } as any, { dispatch } as any, actions$ as any);
		component.activeCustomer = customer;
		component.ngOnChanges();
		component.editCustomer();
	});

	it('saves a customer without an email and a phone, which Firestore would reject as undefined', () => {
		expect(component.editCustomerForm.valid).toBeTrue();
		expect(dispatch.calls.mostRecent().args[0].customer).toEqual({ ...customer, email: '', phone: '' });
	});

	it('closes only after the server has saved the changes', () => {
		actions$.next(editCustomerSuccess({ customer: { ...customer, id: 'other' } }));
		expect(toggleModal).not.toHaveBeenCalled();
		actions$.next(editCustomerSuccess({ customer }));
		expect(toggleModal).toHaveBeenCalledOnceWith('editCustomer');
	});

	it('stays open when the server refuses', () => {
		actions$.next(editCustomerFailure({ error: 'denied', customer }));
		expect(toggleModal).not.toHaveBeenCalled();
		expect(component.inSubmission).toBeFalse();
	});
});
