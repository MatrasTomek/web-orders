import { fakeAsync, tick } from '@angular/core/testing';
import { Action } from '@ngrx/store';
import { of, Subject } from 'rxjs';
import { AppComponent } from './app.component';
import { Access } from './services/auth.service';
import { patchOrderFailure, patchOrderSuccess } from './store/actions/order.actions';

describe('AppComponent', () => {
	it('shows a failed save for a while, counting from the last failure', fakeAsync(() => {
		const actions$ = new Subject<Action>();
		const component = new AppComponent({ access$: of('full') } as any, { select: () => of(false) } as any, {} as any, actions$ as any);
		const shown: boolean[] = [];
		component.saveFailed$.subscribe((value) => shown.push(value));
		const failure = patchOrderFailure({ orderId: '1', changes: {}, error: 'denied' });

		actions$.next(patchOrderSuccess({ orderId: '1', changes: {} }));
		tick();
		expect(shown).toEqual([]);

		actions$.next(failure);
		tick(4000);
		actions$.next(failure);
		tick(4000);
		expect(shown).toEqual([true, true]);
		tick(2000);
		expect(shown).toEqual([true, true, false]);
	}));

	it('takes a documents-only user to the documents, and shows no other page meanwhile', () => {
		const access$ = new Subject<Access>();
		const router = { url: '/reports', navigateByUrl: jasmine.createSpy('navigateByUrl') };
		const component = new AppComponent({ access$ } as any, { select: () => of(false) } as any, router as any, new Subject() as any);

		access$.next('pending');
		expect(component.showsPage('pending')).toBeFalse();
		expect(router.navigateByUrl).not.toHaveBeenCalled();

		access$.next('docs');
		expect(component.showsPage('docs')).toBeFalse();
		expect(router.navigateByUrl.calls.mostRecent().args[0]).toBe('/docs');

		router.url = '/docs';
		expect(component.showsPage('docs')).toBeTrue();
	});
});
