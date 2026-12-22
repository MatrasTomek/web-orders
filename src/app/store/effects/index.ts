import { CustomerEffects } from './customer.effects';
import { OrderEffects } from './order.effects';
import { SettingsEffects } from './settings.effects';

export const effects: any[] = [CustomerEffects, OrderEffects, SettingsEffects];

export * from './customer.effects';
export * from './order.effects';
export * from './settings.effects';
