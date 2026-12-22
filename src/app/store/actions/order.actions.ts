import { createAction, props } from '@ngrx/store';
import { FieldChanges } from '../../utils/object-path';
import { IOrder } from '../../models/order.model';

export const loadOrders = createAction('[Order] Load Orders');
export const loadOrdersSuccess = createAction('[Order] Load Orders Success', props<{ orders: IOrder[] }>());
export const loadOrdersFailure = createAction('[Order] Load Orders Failure', props<{ error: string }>());

export const addOrder = createAction('[Order] Add Order', props<{ Order: IOrder }>());
export const addOrderSuccess = createAction('[Order] Add Order Success', props<{ order: IOrder }>());
export const addOrderFailure = createAction('[Order] Add Order Failure', props<{ error: string; order?: IOrder }>());

export const editOrder = createAction('[Order] Edit Order', props<{ orderId: string; order: IOrder }>());
export const editOrderSuccess = createAction('[Order] Edit Order Success', props<{ orderId: string; order: IOrder }>());
export const editOrderFailure = createAction('[Order] Edit Order Failure', props<{ error: string; orderId: string }>());

export const deleteOrder = createAction('[Order] Delete Order', props<{ orderId: string }>());
export const deleteOrderSuccess = createAction('[Order] Delete Order Success', props<{ orderId: string }>());
export const deleteOrderFailure = createAction('[Order] Delete Order Failure', props<{ error: string }>());

// Partial update of single fields (inline editing). Shown at once and rolled back when saving fails.
export const patchOrder = createAction('[Order] Patch Order', props<{ orderId: string; changes: FieldChanges }>());
export const patchOrderSuccess = createAction('[Order] Patch Order Success', props<{ orderId: string; changes: FieldChanges }>());
export const patchOrderFailure = createAction(
	'[Order] Patch Order Failure',
	props<{ orderId: string; changes: FieldChanges; error: string }>(),
);
