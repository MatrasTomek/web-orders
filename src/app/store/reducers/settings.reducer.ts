import { createReducer, on } from '@ngrx/store';
import {
	loadSettings,
	loadSettingsFailure,
	loadSettingsSuccess,
	saveSettings,
	saveSettingsFailure,
	saveSettingsSuccess,
} from '../actions/settings.actions';

export interface SettingsState {
	/** Null until loaded, so that nobody sees a margin calculated with a wrong percent. */
	marginPercent: number | null;
	error: string | null;
	saving: boolean;
}

export const initialState: SettingsState = {
	marginPercent: null,
	error: null,
	saving: false,
};

export const settingsReducer = createReducer(
	initialState,
	// The value is cleared on every load, because another user may have logged in since.
	on(loadSettings, () => initialState),
	on(loadSettingsSuccess, (state, { marginPercent }) => ({ ...state, marginPercent })),
	on(loadSettingsFailure, (state, { error }) => ({ ...state, error })),
	on(saveSettings, (state) => ({ ...state, saving: true, error: null })),
	on(saveSettingsSuccess, (state, { marginPercent }) => ({ ...state, marginPercent, saving: false })),
	on(saveSettingsFailure, (state, { error }) => ({ ...state, error, saving: false })),
);
