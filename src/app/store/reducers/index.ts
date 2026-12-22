import { ActionReducerMap } from '@ngrx/store';
import { customerReducer, CustomerState } from './customer.reducer';
import { documentReducer, DocumentState } from './document.reducer';
import { orderReducer, OrderState } from './order.reducer';
import { settingsReducer, SettingsState } from './settings.reducer';
import { spinnerReducer } from './spinner.reducer';

export type SpinnerState = boolean;
export interface AppState {
	customers: CustomerState;
	documents: DocumentState;
	orders: OrderState;
	spinner: SpinnerState;
	settings: SettingsState;
}

export const reducers: ActionReducerMap<AppState> = {
	customers: customerReducer,
	documents: documentReducer,
	orders: orderReducer,
	spinner: spinnerReducer,
	settings: settingsReducer,
};
