import { Component } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Router } from '@angular/router';
import { Access, AuthService } from './services/auth.service';
import { Action, Store } from '@ngrx/store';
import { filter, map, merge, Observable, switchMap, timer } from 'rxjs';
import {
	addCustomer,
	addCustomerFailure,
	deleteCustomer,
	deleteCustomerFailure,
	editCustomer,
	editCustomerFailure,
	patchCustomerFailure,
} from './store/actions/customer.actions';
import { addDocument, addDocumentFailure, attachDocument, attachDocumentFailure } from './store/actions/document.actions';
import {
	addOrder,
	addOrderFailure,
	deleteOrder,
	deleteOrderFailure,
	editOrder,
	editOrderFailure,
	patchOrderFailure,
} from './store/actions/order.actions';
import { isSpinnerVisible } from './store/selectors/spinner.selector';

const FAILURE_MESSAGES: Record<string, string> = {
	[addOrderFailure.type]: 'Nie udało się dodać zlecenia. Spróbuj jeszcze raz.',
	[editOrderFailure.type]: 'Nie udało się zapisać zmian w zleceniu. Spróbuj jeszcze raz.',
	[deleteOrderFailure.type]: 'Nie udało się usunąć zlecenia. Spróbuj jeszcze raz.',
	[addCustomerFailure.type]: 'Nie udało się dodać klienta. Spróbuj jeszcze raz.',
	[editCustomerFailure.type]: 'Nie udało się zapisać zmian klienta. Spróbuj jeszcze raz.',
	[deleteCustomerFailure.type]: 'Nie udało się usunąć klienta. Spróbuj jeszcze raz.',
	[addDocumentFailure.type]: 'Nie udało się zapisać dokumentu. Spróbuj jeszcze raz.',
	[attachDocumentFailure.type]: 'Nie udało się zapisać dokumentu. Spróbuj jeszcze raz.',
	[patchOrderFailure.type]: 'Nie udało się zapisać zmiany. Przywrócono poprzednią wartość.',
	[patchCustomerFailure.type]: 'Nie udało się zapisać zmiany. Przywrócono poprzednią wartość.',
};

/** A new attempt removes the message about the previous one. */
const ATTEMPTS: string[] = [addOrder, editOrder, deleteOrder, addCustomer, editCustomer, deleteCustomer, addDocument, attachDocument].map(
	({ type }) => type,
);

@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss'],
})
export class AppComponent {
	title = 'web-order';
	showSpinner$: Observable<boolean>;

	// Kept here, because the user may leave the page before the answer to a write arrives.
	readonly failureMessage$: Observable<string> = this.actions$.pipe(
		filter(({ type }: Action) => type in FAILURE_MESSAGES || ATTEMPTS.includes(type)),
		map(({ type }) => FAILURE_MESSAGES[type] ?? ''),
		switchMap((message) => merge(timer(0).pipe(map(() => message)), timer(6000).pipe(map(() => '')))),
	);

	constructor(
		public auth: AuthService,
		private store: Store,
		private router: Router,
		private actions$: Actions,
	) {
		this.showSpinner$ = this.store.select(isSpinnerVisible);

		// Guards run only on navigation, and the user may log in on a page they may not see.
		this.auth.access$
			.pipe(filter((access) => access === 'docs' && !this.isDocsRoute()))
			.subscribe(() => this.router.navigateByUrl('/docs', { replaceUrl: true }));
	}

	showsPage(access: Access): boolean {
		return access === 'full' || ((access === 'docs' || access === 'none') && this.isDocsRoute());
	}

	isDocsRoute(): boolean {
		return this.router.url.startsWith('/docs');
	}
}
