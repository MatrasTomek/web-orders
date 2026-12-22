import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { from, of } from 'rxjs';
import { catchError, concatMap, map, switchMap } from 'rxjs/operators';
import { SettingsService } from '../../services/settings.service';
import {
	loadSettings,
	loadSettingsFailure,
	loadSettingsSuccess,
	saveSettings,
	saveSettingsFailure,
	saveSettingsSuccess,
} from '../actions/settings.actions';

@Injectable()
export class SettingsEffects {
	constructor(private actions$: Actions, private settingsService: SettingsService) {}

	loadSettings$ = createEffect(() =>
		this.actions$.pipe(
			ofType(loadSettings),
			switchMap(() =>
				from(this.settingsService.getMarginPercent()).pipe(
					map((marginPercent) => loadSettingsSuccess({ marginPercent })),
					catchError((error) => of(loadSettingsFailure({ error: error.message }))),
				),
			),
		),
	);

	saveSettings$ = createEffect(() =>
		this.actions$.pipe(
			ofType(saveSettings),
			concatMap(({ marginPercent }) =>
				from(this.settingsService.saveMarginPercent(marginPercent)).pipe(
					map(() => saveSettingsSuccess({ marginPercent })),
					catchError((error) => of(saveSettingsFailure({ error: error.message }))),
				),
			),
		),
	);
}
