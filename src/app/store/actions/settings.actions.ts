import { createAction, props } from '@ngrx/store';

export const loadSettings = createAction('[Settings] Load Settings');
export const loadSettingsSuccess = createAction('[Settings] Load Settings Success', props<{ marginPercent: number }>());
export const loadSettingsFailure = createAction('[Settings] Load Settings Failure', props<{ error: string }>());

export const saveSettings = createAction('[Settings] Save Settings', props<{ marginPercent: number }>());
export const saveSettingsSuccess = createAction('[Settings] Save Settings Success', props<{ marginPercent: number }>());
export const saveSettingsFailure = createAction('[Settings] Save Settings Failure', props<{ error: string }>());
