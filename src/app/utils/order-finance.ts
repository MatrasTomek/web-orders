import { IOrder } from '../models/order.model';
import { parseAmount, toCents } from './money';

export type Currency = 'PLN' | 'EUR';

/** Amounts in cents; null means "cannot be calculated". */
export interface OrderFinance {
	revenue: number | null;
	deduction: number | null;
	cost: number | null;
	margin: number | null;
}

export type FreightField = 'customerFreight' | 'carrierFreight';

// Before the currency switch was introduced, the currency was typed after the amount, e.g. `1500 PLN`.
const TYPED_CURRENCY = /\s*(pln|zł|eur|euro|€)\.?\s*$/i;

function typedCurrency(raw: unknown): Currency | null {
	const match = TYPED_CURRENCY.exec(String(raw ?? ''));
	return match && (/pln|zł/i.test(match[1]) ? 'PLN' : 'EUR');
}

/** Freight text without a currency typed after it. */
export function withoutCurrency(raw: unknown): string {
	return String(raw ?? '').replace(TYPED_CURRENCY, '');
}

export function orderCurrency({ conditions }: IOrder): Currency {
	if (typeof conditions?.isFrachtPln === 'boolean') {
		return conditions.isFrachtPln ? 'PLN' : 'EUR';
	}
	return typedCurrency(conditions?.customerFreight) ?? typedCurrency(conditions?.carrierFreight) ?? 'EUR';
}

/** Freight in the currency of the order; null when it is missing, incorrect or typed in the other currency. */
export function freightAmount(order: IOrder, field: FreightField): number | null {
	const raw: unknown = order.conditions?.[field];
	const typed = typedCurrency(raw);
	if (typed && typed !== orderCurrency(order)) {
		return null;
	}
	return parseAmount(typeof raw === 'string' ? withoutCurrency(raw) : raw);
}

/** Freight as it was entered, with the currency given exactly once. */
export function freightText(order: IOrder, field: FreightField): string {
	const raw: unknown = order.conditions?.[field];
	return typedCurrency(raw) ? String(raw) : `${raw || '-'} ${orderCurrency(order)}`;
}

/** margin = client freight - client freight * percent - carrier freight */
export function orderFinance(order: IOrder, percent: number | null): OrderFinance {
	const revenue = amountInCents(order, 'customerFreight');
	const cost = amountInCents(order, 'carrierFreight');
	const deduction = revenue === null || percent === null ? null : toCents(((revenue / 100) * percent) / 100);
	const margin = revenue === null || deduction === null || cost === null ? null : revenue - deduction - cost;
	return { revenue, deduction, cost, margin };
}

function amountInCents(order: IOrder, field: FreightField): number | null {
	const amount = freightAmount(order, field);
	return amount === null ? null : toCents(amount);
}
