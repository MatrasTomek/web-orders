import { createReducer, on } from '@ngrx/store';
import { finishWrite, mergeSaved, PendingWrites, Records, startWrite } from '../../utils/pending-writes';
import {
	loadOrders,
	loadOrdersSuccess,
	loadOrdersFailure,
	addOrder,
	addOrderSuccess,
	addOrderFailure,
	editOrder,
	editOrderSuccess,
	editOrderFailure,
	deleteOrder,
	deleteOrderSuccess,
	deleteOrderFailure,
	patchOrder,
	patchOrderSuccess,
	patchOrderFailure,
} from '../actions/order.actions';
import { attachDocumentSuccess } from '../actions/document.actions';
import { IOrder } from '../../models/order.model';

export interface OrderState {
	orders: IOrder[];
	pending: PendingWrites;
	error: string | null;
	loading: boolean;
	loadFailed: boolean;
	/** Whether the whole list has been read; a single added record does not count. */
	loaded: boolean;
}

export const initialState: OrderState = {
	orders: [],
	pending: {},
	error: null,
	loading: false,
	loadFailed: false,
	loaded: false,
};

const records = ({ orders, pending }: OrderState): Records<IOrder> => ({ items: orders, pending });

const withRecords = (state: OrderState, { items, pending }: Records<IOrder>): OrderState => ({ ...state, orders: items, pending });

export const orderReducer = createReducer(
	initialState,
	on(loadOrders, (state) => ({ ...state, loading: true, loadFailed: false })),
	on(loadOrdersSuccess, (state, { orders }) => ({ ...state, orders, loading: false, loaded: true })),
	on(loadOrdersFailure, (state, { error }) => ({ ...state, error, loading: false, loadFailed: true })),
	on(addOrder, (state) => ({ ...state, loading: true })),
	on(addOrderSuccess, (state, { order }) => ({
		...state,
		orders: [order, ...state.orders.filter(({ id }) => id !== order.id)],
		loading: false,
	})),
	on(addOrderFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(editOrder, (state) => ({ ...state, loading: true })),
	on(editOrderSuccess, (state, { orderId, order }) => ({
		...withRecords(state, mergeSaved(records(state), orderId, order)),
		loading: false,
	})),
	on(editOrderFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(deleteOrder, (state) => ({ ...state, loading: true })),
	on(deleteOrderSuccess, (state, { orderId }) => ({
		...state,
		orders: state.orders.filter((c) => c.id !== orderId),
		loading: false,
	})),
	on(deleteOrderFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(attachDocumentSuccess, (state, { id, documentUrl }) => ({
		...state,
		orders: state.orders.map((order) => (order.id === id ? { ...order, documentUrl } : order)),
	})),
	on(patchOrder, (state, { orderId, changes }) => withRecords(state, startWrite(records(state), orderId, changes))),
	on(patchOrderSuccess, (state, { orderId, changes }) => withRecords(state, finishWrite(records(state), orderId, changes, true))),
	on(patchOrderFailure, (state, { orderId, changes, error }) => ({
		...withRecords(state, finishWrite(records(state), orderId, changes, false)),
		error,
	})),
);
