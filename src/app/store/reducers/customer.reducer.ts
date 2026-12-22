import { createReducer, on } from '@ngrx/store';
import { finishWrite, mergeSaved, PendingWrites, Records, startWrite } from '../../utils/pending-writes';
import {
	loadCustomers,
	loadCustomersSuccess,
	loadCustomersFailure,
	addCustomer,
	addCustomerSuccess,
	addCustomerFailure,
	editCustomer,
	editCustomerSuccess,
	editCustomerFailure,
	deleteCustomer,
	deleteCustomerSuccess,
	deleteCustomerFailure,
	patchCustomer,
	patchCustomerSuccess,
	patchCustomerFailure,
} from '../actions/customer.actions';
import ICustomer from '../../models/customer.model';

export interface CustomerState {
	customers: ICustomer[];
	pending: PendingWrites;
	error: string | null;
	loading: boolean;
}

export const initialState: CustomerState = {
	customers: [],
	pending: {},
	error: null,
	loading: false,
};

const records = ({ customers, pending }: CustomerState): Records<ICustomer> => ({ items: customers, pending });

const withRecords = (state: CustomerState, { items, pending }: Records<ICustomer>): CustomerState => ({ ...state, customers: items, pending });

export const customerReducer = createReducer(
	initialState,
	on(loadCustomers, (state) => ({ ...state, loading: true })),
	on(loadCustomersSuccess, (state, { customers }) => ({ ...state, customers, loading: false })),
	on(loadCustomersFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(addCustomer, (state) => ({ ...state, loading: true })),
	on(addCustomerSuccess, (state, { customer }) => ({
		...state,
		customers: [customer, ...state.customers],
		loading: false,
	})),
	on(addCustomerFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(editCustomer, (state) => ({ ...state, loading: true })),
	on(editCustomerSuccess, (state, { customer }) => ({
		...withRecords(state, mergeSaved(records(state), customer.id!, customer)),
		loading: false,
	})),
	on(editCustomerFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(deleteCustomer, (state) => ({ ...state, loading: true })),
	on(deleteCustomerSuccess, (state, { customerId }) => ({
		...state,
		customers: state.customers.filter((c) => c.id !== customerId),
		loading: false,
	})),
	on(deleteCustomerFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(patchCustomer, (state, { customerId, changes }) => withRecords(state, startWrite(records(state), customerId, changes))),
	on(patchCustomerSuccess, (state, { customerId, changes }) => withRecords(state, finishWrite(records(state), customerId, changes, true))),
	on(patchCustomerFailure, (state, { customerId, changes, error }) => ({
		...withRecords(state, finishWrite(records(state), customerId, changes, false)),
		error,
	}))
);
