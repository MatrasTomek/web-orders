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

// Before the currency switch was introduced, the currency was typed after the amount, e.g. `1500 PLN`.
const TYPED_CURRENCY = /\s*(pln|zł|eur|euro|€)\.?\s*$/i;

export function orderCurrency({ conditions }: IOrder): Currency {
	if (typeof conditions?.isFrachtPln === 'boolean') {
		return conditions.isFrachtPln ? 'PLN' : 'EUR';
	}
	const freights = [conditions?.customerFreight, conditions?.carrierFreight];
	return freights.some((freight) => /(pln|zł)\.?\s*$/i.test(String(freight ?? ''))) ? 'PLN' : 'EUR';
}

/** Freight as a number; null when it is missing or incorrect. */
export function freightAmount(raw: unknown): number | null {
	return parseAmount(typeof raw === 'string' ? raw.replace(TYPED_CURRENCY, '') : raw);
}

/** margin = client freight - client freight * percent - carrier freight */
export function orderFinance(order: IOrder, percent: number | null): OrderFinance {
	const revenue = amountInCents(order.conditions?.customerFreight);
	const cost = amountInCents(order.conditions?.carrierFreight);
	const deduction = revenue === null || percent === null ? null : toCents(((revenue / 100) * percent) / 100);
	const margin = revenue === null || deduction === null || cost === null ? null : revenue - deduction - cost;
	return { revenue, deduction, cost, margin };
}

function amountInCents(raw: unknown): number | null {
	const amount = freightAmount(raw);
	return amount === null ? null : toCents(amount);
}
