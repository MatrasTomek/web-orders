import { IOrder, isStandaloneDocumentOrder } from '../models/order.model';
import { toDate } from './date';
import { Currency, orderCurrency, OrderFinance, orderFinance } from './order-finance';
import { DateRange } from './report-period';

export type ReportDateField = 'loadDate' | 'unloadDate';

export interface ReportRow extends OrderFinance {
	id?: string;
	orderNumber: string;
	date: Date;
	client: string;
	carrier: string;
	route: string;
}

/** Totals in cents. Missing freights count as 0; `incomplete` says how many orders have one. */
export interface CurrencyReport {
	currency: Currency;
	rows: ReportRow[];
	revenue: number;
	cost: number;
	/** Null when the percent is not known. */
	deduction: number | null;
	margin: number | null;
	incomplete: number;
}

export interface OrderReport {
	currencies: CurrencyReport[];
	/** Orders left out of every period because they have no valid date. */
	undated: number;
}

export function buildOrderReport(orders: IOrder[], range: DateRange, dateField: ReportDateField, percent: number | null): OrderReport {
	const rows: Record<Currency, ReportRow[]> = { PLN: [], EUR: [] };
	let undated = 0;

	for (const order of orders) {
		if (isStandaloneDocumentOrder(order)) {
			continue;
		}
		const date = toDate(order.orderDetails?.[dateField]);
		if (!date) {
			undated++;
		} else if (date >= range.start && date < range.end) {
			rows[orderCurrency(order)].push(toRow(order, date, percent));
		}
	}

	return {
		currencies: (['PLN', 'EUR'] as Currency[])
			.filter((currency) => rows[currency].length > 0)
			.map((currency) => summarize(currency, rows[currency], percent)),
		undated,
	};
}

function toRow(order: IOrder, date: Date, percent: number | null): ReportRow {
	const { loadPlace, unloadPlace } = order.orderDetails;
	return {
		id: order.id,
		orderNumber: order.orderNumber || '—',
		date,
		client: order.clientDetails?.name || '—',
		carrier: order.carrierDetails?.name || '—',
		route: [loadPlace, unloadPlace].filter(Boolean).join(' – ') || '—',
		...orderFinance(order, percent),
	};
}

function summarize(currency: Currency, rows: ReportRow[], percent: number | null): CurrencyReport {
	const sum = (field: keyof OrderFinance) => rows.reduce((total, row) => total + (row[field] ?? 0), 0);
	const revenue = sum('revenue');
	const cost = sum('cost');
	const deduction = percent === null ? null : sum('deduction');
	return {
		currency,
		rows: [...rows].sort((a, b) => a.date.getTime() - b.date.getTime()),
		revenue,
		cost,
		deduction,
		margin: deduction === null ? null : revenue - deduction - cost,
		incomplete: rows.filter((row) => row.revenue === null || row.cost === null).length,
	};
}
