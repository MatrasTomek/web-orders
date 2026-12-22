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

export function orderCurrency(order: IOrder): Currency {
	return order.conditions?.isFrachtPln ? 'PLN' : 'EUR';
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
	const amount = parseAmount(raw);
	return amount === null ? null : toCents(amount);
}
