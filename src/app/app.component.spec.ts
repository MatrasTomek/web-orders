import { fakeAsync, tick } from '@angular/core/testing';
import { Action } from '@ngrx/store';
import { of, Subject } from 'rxjs';
import { AppComponent } from './app.component';
import { patchOrderFailure, patchOrderSuccess } from './store/actions/order.actions';

describe('AppComponent', () => {
	it('shows a failed save for a while, counting from the last failure', fakeAsync(() => {
		const actions$ = new Subject<Action>();
		const component = new AppComponent({} as any, { select: () => of(false) } as any, {} as any, actions$ as any);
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
});
