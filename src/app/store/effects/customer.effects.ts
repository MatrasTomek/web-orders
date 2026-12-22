import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, map, mergeMap } from 'rxjs/operators';
import { defer, from, of } from 'rxjs';
import { CustomerService } from '../../services/customer.service';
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
import { Injectable } from '@angular/core';

@Injectable()
export class CustomerEffects {
	constructor(private actions$: Actions, private customerService: CustomerService) {}

	loadCustomers$ = createEffect(() =>
		this.actions$.pipe(
			ofType(loadCustomers),
			mergeMap(() =>
				from(this.customerService.getCustomers()).pipe(
					map((customers) => loadCustomersSuccess({ customers })),
					catchError((error) => of(loadCustomersFailure({ error: error.message })))
				)
			)
		)
	);

	addCustomer$ = createEffect(() =>
		this.actions$.pipe(
			ofType(addCustomer),
			mergeMap(({ customer }) =>
				defer(() => this.customerService.createCustomer(customer)).pipe(
					map(({ id }) => addCustomerSuccess({ customer: { ...customer, id } })),
					catchError((error) => of(addCustomerFailure({ error: error.message, customer })))
				)
			)
		)
	);

	editCustomer$ = createEffect(() =>
		this.actions$.pipe(
			ofType(editCustomer),
			mergeMap(({ customer }) => {
				return from(this.customerService.editCustomer(customer.id!, customer)).pipe(
					map(() => editCustomerSuccess({ customer })),
					catchError((error) => of(editCustomerFailure({ error: error.message, customer })))
				);
			})
		)
	);

	deleteCustomer$ = createEffect(() =>
		this.actions$.pipe(
			ofType(deleteCustomer),
			mergeMap(({ customerId }) => {
				return from(this.customerService.deleteCustomer(customerId)).pipe(
					map(() => deleteCustomerSuccess({ customerId })),
					catchError((error) => of(deleteCustomerFailure({ error: error.message })))
				);
			})
		)
	);

	patchCustomer$ = createEffect(() =>
		this.actions$.pipe(
			ofType(patchCustomer),
			mergeMap(({ customerId, changes }) =>
				from(this.customerService.patchCustomer(customerId, changes)).pipe(
					map(() => patchCustomerSuccess({ customerId, changes })),
					catchError((error) => of(patchCustomerFailure({ customerId, changes, error: error.message })))
				)
			)
		)
	);
}
