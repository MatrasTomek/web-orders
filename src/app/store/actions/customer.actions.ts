import { createAction, props } from '@ngrx/store';
import { FieldChanges } from '../../utils/object-path';
import ICustomer from '../../models/customer.model';

export const loadCustomers = createAction('[Customer] Load Customers');
export const loadCustomersSuccess = createAction('[Customer] Load Customers Success', props<{ customers: ICustomer[] }>());
export const loadCustomersFailure = createAction('[Customer] Load Customers Failure', props<{ error: string }>());

export const addCustomer = createAction('[Customer] Add Customer', props<{ customer: ICustomer }>());
export const addCustomerSuccess = createAction('[Customer] Add Customer Success', props<{ customer: ICustomer }>());
export const addCustomerFailure = createAction('[Customer] Add Customer Failure', props<{ error: string; customer: ICustomer }>());

export const editCustomer = createAction('[Customer] Edit Customer', props<{ customer: ICustomer }>());
export const editCustomerSuccess = createAction('[Customer] Edit Customer Success', props<{ customer: ICustomer }>());
export const editCustomerFailure = createAction('[Customer] Edit Customer Failure', props<{ error: string; customer: ICustomer }>());

export const deleteCustomer = createAction('[Customer] Delete Customer', props<{ customerId: string }>());
export const deleteCustomerSuccess = createAction('[Customer] Delete Customer Success', props<{ customerId: string }>());
export const deleteCustomerFailure = createAction('[Customer] Delete Customer Failure', props<{ error: string }>());

// Partial update of single fields (inline editing). Shown at once and rolled back when saving fails.
export const patchCustomer = createAction('[Customer] Patch Customer', props<{ customerId: string; changes: FieldChanges }>());
export const patchCustomerSuccess = createAction('[Customer] Patch Customer Success', props<{ customerId: string; changes: FieldChanges }>());
export const patchCustomerFailure = createAction(
	'[Customer] Patch Customer Failure',
	props<{ customerId: string; changes: FieldChanges; error: string }>(),
);
