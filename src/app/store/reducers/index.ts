import { ActionReducerMap } from '@ngrx/store';
import { customerReducer, CustomerState } from './customer.reducer';
import { orderReducer, OrderState } from './order.reducer';
import { settingsReducer, SettingsState } from './settings.reducer';
import { spinnerReducer } from './spinner.reducer';

export type SpinnerState = boolean;
export interface AppState {
	customers: CustomerState;
	orders: OrderState;
	spinner: SpinnerState;
	settings: SettingsState;
}

export const reducers: ActionReducerMap<AppState> = {
	customers: customerReducer,
	orders: orderReducer,
	spinner: spinnerReducer,
	settings: settingsReducer,
};
