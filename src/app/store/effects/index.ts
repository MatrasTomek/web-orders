import { CustomerEffects } from './customer.effects';
import { DocumentEffects } from './document.effects';
import { OrderEffects } from './order.effects';
import { SettingsEffects } from './settings.effects';

export const effects: any[] = [CustomerEffects, DocumentEffects, OrderEffects, SettingsEffects];

export * from './customer.effects';
export * from './document.effects';
export * from './order.effects';
export * from './settings.effects';
