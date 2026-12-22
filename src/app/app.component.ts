import { Component } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Router } from '@angular/router';
import { Access, AuthService } from './services/auth.service';
import { Store } from '@ngrx/store';
import { filter, map, merge, Observable, switchMap, timer } from 'rxjs';
import { patchCustomerFailure } from './store/actions/customer.actions';
import { patchOrderFailure } from './store/actions/order.actions';
import { isSpinnerVisible } from './store/selectors/spinner.selector';

@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss'],
})
export class AppComponent {
	title = 'web-order';
	showSpinner$: Observable<boolean>;

	// Kept here, because the user may leave the page before the answer to an inline edit arrives.
	readonly saveFailed$: Observable<boolean> = this.actions$.pipe(
		ofType(patchOrderFailure, patchCustomerFailure),
		switchMap(() =>
			merge(
				timer(0).pipe(map(() => true)),
				timer(6000).pipe(map(() => false)),
			),
		),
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
		return access === 'full' || (access !== 'pending' && this.isDocsRoute());
	}

	isDocsRoute(): boolean {
		return this.router.url.startsWith('/docs');
	}
}
