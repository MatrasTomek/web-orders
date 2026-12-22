import { createFeatureSelector, createSelector } from '@ngrx/store';
import { SettingsState } from '../reducers/settings.reducer';

export const selectSettingsState = createFeatureSelector<SettingsState>('settings');

export const selectMarginPercent = createSelector(selectSettingsState, (state) => state.marginPercent);

export const selectSettingsSaving = createSelector(selectSettingsState, (state) => state.saving);
