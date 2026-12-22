import { createReducer, on } from '@ngrx/store';
import { applyChanges, revertChanges } from '../../utils/object-path';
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
	patchOrderFailure,
} from '../actions/order.actions';
import { IOrder } from '../../models/order.model';

export interface OrderState {
	orders: IOrder[];
	error: string | null;
	loading: boolean;
}

export const initialState: OrderState = {
	orders: [],
	error: null,
	loading: false,
};

export const orderReducer = createReducer(
	initialState,
	on(loadOrders, (state) => ({ ...state, loading: true })),
	on(loadOrdersSuccess, (state, { orders }) => ({ ...state, orders, loading: false })),
	on(loadOrdersFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(addOrder, (state) => ({ ...state, loading: true })),
	on(addOrderSuccess, (state, { order }) => ({
		...state,
		orders: [order, ...state.orders],
		loading: false,
	})),
	on(addOrderFailure, (state, { error }) => ({ ...state, error, loading: false })),
	on(editOrder, (state) => ({ ...state, loading: true })),
	on(editOrderSuccess, (state, { orderId, order }) => ({
		...state,
		orders: state.orders.map((c) => (c.id === orderId ? order : c)),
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
	on(patchOrder, (state, { orderId, changes }) => ({
		...state,
		orders: state.orders.map((item) => (item.id === orderId ? applyChanges(item, changes) : item)),
	})),
	on(patchOrderFailure, (state, { orderId, changes, previous, error }) => ({
		...state,
		orders: state.orders.map((item) => (item.id === orderId ? revertChanges(item, changes, previous) : item)),
		error,
	}))
);
