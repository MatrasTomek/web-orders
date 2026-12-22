import { createFeatureSelector, createSelector } from '@ngrx/store';
import { OrderState } from '../reducers/order.reducer';

export const selectOrderState = createFeatureSelector<OrderState>('orders');

export const selectAllOrders = createSelector(selectOrderState, (state) => state.orders);

export const selectOrdersLoading = createSelector(selectOrderState, (state) => state.loading);

export const selectOrdersLoadFailed = createSelector(selectOrderState, (state) => state.loadFailed);

export const selectOrdersLoaded = createSelector(selectOrderState, (state) => state.loaded);
