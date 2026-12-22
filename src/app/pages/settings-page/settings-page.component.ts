import { Component, OnDestroy, OnInit } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Subject, takeUntil } from 'rxjs';
import {
	loadSettings,
	loadSettingsFailure,
	loadSettingsSuccess,
	saveSettings,
	saveSettingsFailure,
	saveSettingsSuccess,
} from 'src/app/store/actions/settings.actions';
import { selectSettingsSaving } from 'src/app/store/selectors/settings.selectors';
import { parseDecimal } from 'src/app/utils/money';

@Component({
	selector: 'app-settings-page',
	templateUrl: './settings-page.component.html',
	styleUrls: ['./settings-page.component.scss'],
})
export class SettingsPageComponent implements OnInit, OnDestroy {
	percentText = '';
	loaded = false;
	saving$ = this.store.select(selectSettingsSaving);
	message: { text: string; color: 'success' | 'warning' } | null = null;

	private destroy$ = new Subject<void>();

	constructor(private store: Store, private actions$: Actions) {}

	/** Null when the text is not a percent between 0 and 100. */
	get percent(): number | null {
		const value = parseDecimal(this.percentText);
		return value !== null && value >= 0 && value <= 100 ? value : null;
	}

	ngOnInit() {
		this.actions$
			.pipe(
				ofType(loadSettingsSuccess, loadSettingsFailure, saveSettingsSuccess, saveSettingsFailure),
				takeUntil(this.destroy$),
			)
			.subscribe((action) => {
				switch (action.type) {
					case loadSettingsSuccess.type:
						this.percentText = String(action.marginPercent).replace('.', ',');
						this.loaded = true;
						break;
					case loadSettingsFailure.type:
						this.message = { text: 'Nie udało się wczytać ustawień. Odśwież stronę.', color: 'warning' };
						break;
					case saveSettingsSuccess.type:
						this.message = { text: 'Ustawienia zapisane.', color: 'success' };
						break;
					case saveSettingsFailure.type:
						this.message = { text: 'Nie udało się zapisać ustawień. Spróbuj ponownie.', color: 'warning' };
				}
			});
		this.store.dispatch(loadSettings());
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.destroy$.complete();
	}

	submit() {
		if (this.percent !== null) {
			this.message = null;
			this.store.dispatch(saveSettings({ marginPercent: this.percent }));
		}
	}
}
