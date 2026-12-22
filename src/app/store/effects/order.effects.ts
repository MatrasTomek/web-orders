import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap } from 'rxjs/operators';
import { defer, from, of } from 'rxjs';
import { OrderService } from '../../services/order.service';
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
import { Injectable } from '@angular/core';

@Injectable()
export class OrderEffects {
	constructor(private actions$: Actions, private orderService: OrderService) {}

	loadOrders$ = createEffect(() =>
		this.actions$.pipe(
			ofType(loadOrders),
			mergeMap(() =>
				from(this.orderService.getOrders()).pipe(
					map((orders) => loadOrdersSuccess({ orders })),
					catchError((error) => of(loadOrdersFailure({ error: error.message })))
				)
			)
		)
	);

	addOrder$ = createEffect(() =>
		this.actions$.pipe(
			ofType(addOrder),
			mergeMap(({ Order }) =>
				defer(() => this.orderService.createOrder(Order)).pipe(
					map(({ id }) => addOrderSuccess({ order: { ...Order, id } })),
					catchError((error) => of(addOrderFailure({ error: error.message, order: Order })))
				)
			)
		)
	);

	editOrder$ = createEffect(() =>
		this.actions$.pipe(
			ofType(editOrder),
			mergeMap(({ orderId, order }) => {
				return from(this.orderService.editOrder(orderId, order)).pipe(
					map(() => editOrderSuccess({ orderId, order })),
					catchError((error) => of(editOrderFailure({ error: error.message, orderId })))
				);
			})
		)
	);

	deleteOrder$ = createEffect(() =>
		this.actions$.pipe(
			ofType(deleteOrder),
			mergeMap(({ orderId }) => {
				return from(this.orderService.deleteOrder(orderId)).pipe(
					map(() => deleteOrderSuccess({ orderId })),
					catchError((error) => of(deleteOrderFailure({ error: error.message })))
				);
			})
		)
	);

	patchOrder$ = createEffect(() =>
		this.actions$.pipe(
			ofType(patchOrder),
			mergeMap(({ orderId, changes }) =>
				from(this.orderService.patchOrder(orderId, changes)).pipe(
					map(() => patchOrderSuccess({ orderId, changes })),
					catchError((error) => of(patchOrderFailure({ orderId, changes, error: error.message })))
				)
			)
		)
	);
}
