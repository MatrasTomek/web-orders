import { IOrder } from '../models/order.model';
import { fromDateInputValue, toDate, toDateInputValue } from './date';
import { formatCents, formatPercent, parseAmount, parseDecimal, toCents } from './money';
import { getPath, removePath, setPath } from './object-path';
import { freightText, orderCurrency, orderFinance } from './order-finance';
import { buildOrderReport } from './order-report';
import { customRange, periodLabel, periodRange, rangeLabel, shiftAnchor } from './report-period';
import { syncRows } from './sync-rows';

function order(conditions: object, loadDate: any = new Date(2026, 11, 10).getTime(), extra: object = {}): IOrder {
	return { orderDetails: { loadDate, unloadDate: loadDate }, conditions, ...extra } as IOrder;
}

describe('money', () => {
	it('reads amounts in the formats people type', () => {
		expect(parseAmount('1200.50')).toBe(1200.5);
		expect(parseAmount('1 200,50')).toBe(1200.5);
		expect(parseAmount('1\u00a0200,50')).toBe(1200.5);
		expect(parseAmount('1.200,50')).toBe(1200.5);
		expect(parseAmount(900)).toBe(900);
		expect(parseAmount('0')).toBe(0);
	});

	it('returns null instead of guessing', () => {
		['', ' ', 'abc', '12 EUR', '1,2,3', '1e3', '1.200', '1,200', '12.000', '1,200.50', '12.34,5', '1, 200', '1.2 00', null, undefined, NaN, {}].forEach((raw) => expect(parseAmount(raw)).toBeNull());
	});

	it('allows more decimals in a percent', () => {
		expect(parseDecimal('2,125')).toBe(2.125);
		expect(formatPercent(2.125)).toBe('2,125%');
	});

	it('rounds half cents up despite binary fractions', () => {
		expect(toCents(1.005)).toBe(101);
		expect(toCents(0.1) + toCents(0.2)).toBe(toCents(0.3));
	});

	it('formats cents', () => {
		expect(formatCents(1234567).replace(/\s/g, ' ')).toBe('12 345,67');
		expect(formatCents(null)).toBe('—');
	});
});

describe('object path', () => {
	const source = { a: { b: 1, c: 2 }, d: { e: 3 } };

	it('sets a nested value without mutating the source', () => {
		const result = setPath(Object.freeze(source), 'a.b', 9);
		expect(result).toEqual({ a: { b: 9, c: 2 }, d: { e: 3 } });
		expect(source.a.b).toBe(1);
		expect(result.d).toBe(source.d);
	});

	it('creates missing parents and reads through them', () => {
		expect(setPath({} as any, 'x.y', 1)).toEqual({ x: { y: 1 } });
		expect(getPath({}, 'x.y')).toBeUndefined();
	});

	it('removes a nested field without mutating the source', () => {
		expect(removePath(Object.freeze(source), 'a.b')).toEqual({ a: { c: 2 }, d: { e: 3 } } as any);
		expect(removePath({} as any, 'x.y')).toEqual({});
		expect(source.a.b).toBe(1);
	});
});

describe('orderFinance', () => {
	it('subtracts the percent and the carrier cost from the revenue', () => {
		expect(orderFinance(order({ customerFreight: '1000', carrierFreight: '700' }), 5)).toEqual({
			revenue: 100000,
			deduction: 5000,
			cost: 70000,
			margin: 25000,
		});
	});

	it('reads old orders with the currency typed after the amount', () => {
		const old = order({ customerFreight: '1500 PLN', carrierFreight: '1 200,50 zł' });
		expect(orderCurrency(old)).toBe('PLN');
		expect(orderFinance(old, 0).margin).toBe(29950);
		expect(orderCurrency(order({ customerFreight: '900 EUR', carrierFreight: '800' }))).toBe('EUR');
	});

	it('never counts an amount typed in the other currency', () => {
		const contradicting = order({ customerFreight: '1500 PLN', carrierFreight: '300', isFrachtPln: false });
		expect(orderFinance(contradicting, 0)).toEqual({ revenue: null, deduction: null, cost: 30000, margin: null });
		const mixed = order({ customerFreight: '1500 PLN', carrierFreight: '300 EUR' });
		expect(orderFinance(mixed, 0)).toEqual({ revenue: 150000, deduction: 0, cost: null, margin: null });
	});

	it('prints the currency once', () => {
		expect(freightText(order({ carrierFreight: '1200 PLN', isFrachtPln: true }), 'carrierFreight')).toBe('1200 PLN');
		expect(freightText(order({ carrierFreight: '1200', isFrachtPln: true }), 'carrierFreight')).toBe('1200 PLN');
		expect(freightText(order({}), 'carrierFreight')).toBe('- EUR');
	});

	it('gives no margin when any part is unknown, and a negative one for a loss', () => {
		expect(orderFinance(order({ customerFreight: '1000', carrierFreight: '700' }), null).margin).toBeNull();
		expect(orderFinance(order({ customerFreight: '1000', carrierFreight: '' }), 5).margin).toBeNull();
		expect(orderFinance(order({ customerFreight: '100', carrierFreight: '100' }), 10).margin).toBe(-1000);
	});
});

describe('date', () => {
	it('keeps the time of day when the day changes', () => {
		const replaced = new Date(2026, 0, 5, 14, 30).getTime();
		expect(new Date(fromDateInputValue('2026-02-07', replaced))).toEqual(new Date(2026, 1, 7, 14, 30));
		expect(new Date(fromDateInputValue('2026-02-07', null))).toEqual(new Date(2026, 1, 7));
	});

	it('reads every stored format and rejects the rest', () => {
		const date = new Date(2026, 1, 3);
		expect(toDateInputValue(date.getTime())).toBe('2026-02-03');
		expect(toDate({ toDate: () => date })).toEqual(date);
		expect(toDate({ seconds: date.getTime() / 1000, nanoseconds: 0 })).toEqual(date);
		expect(toDate('nonsense')).toBeNull();
		expect(toDate(null)).toBeNull();
		expect(toDateInputValue(undefined)).toBe('');
	});
});

describe('report period', () => {
	const range = (y: number, m: number, d: number, y2: number, m2: number, d2: number) => ({
		start: new Date(y, m, d),
		end: new Date(y2, m2, d2),
	});

	it('finds the calendar period', () => {
		expect(periodRange('month', new Date(2026, 11, 22))).toEqual(range(2026, 11, 1, 2027, 0, 1));
		expect(periodRange('quarter', new Date(2026, 4, 31))).toEqual(range(2026, 3, 1, 2026, 6, 1));
		expect(periodRange('year', new Date(2026, 4, 31))).toEqual(range(2026, 0, 1, 2027, 0, 1));
	});

	it('starts the week on Monday', () => {
		expect(periodRange('week', new Date(2026, 11, 27))).toEqual(range(2026, 11, 21, 2026, 11, 28)); // Sunday
		expect(periodRange('week', new Date(2026, 11, 21))).toEqual(range(2026, 11, 21, 2026, 11, 28)); // Monday
	});

	it('moves by one period without skipping short months', () => {
		expect(periodRange('month', shiftAnchor('month', new Date(2026, 0, 31), 1)).start).toEqual(new Date(2026, 1, 1));
		expect(periodRange('month', shiftAnchor('month', new Date(2026, 2, 31), -1)).start).toEqual(new Date(2026, 1, 1));
		expect(periodRange('week', shiftAnchor('week', new Date(2026, 0, 1), -1)).start).toEqual(new Date(2025, 11, 22));
	});

	it('includes both ends of a custom range and rejects a reversed one', () => {
		const custom = customRange(new Date(2026, 0, 5, 12), new Date(2026, 0, 5))!;
		expect(custom).toEqual(range(2026, 0, 5, 2026, 0, 6));
		expect(rangeLabel(custom)).toBe('05.01.2026 – 05.01.2026');
		expect(customRange(new Date(2026, 0, 6), new Date(2026, 0, 5))).toBeNull();
	});

	it('labels periods in Polish', () => {
		expect(periodLabel('month', periodRange('month', new Date(2026, 11, 1)))).toBe('grudzień 2026');
		expect(periodLabel('quarter', periodRange('quarter', new Date(2026, 11, 1)))).toBe('IV kwartał 2026');
	});
});

describe('buildOrderReport', () => {
	const december = periodRange('month', new Date(2026, 11, 1));
	const pln = { isFrachtPln: true, customerFreight: '1000', carrierFreight: '700' };

	it('keeps currencies apart', () => {
		const report = buildOrderReport(
			[order(pln), order(pln), order({ customerFreight: '500.50', carrierFreight: '400' })],
			december,
			'loadDate',
			10,
		);
		expect(report.currencies.map((c) => [c.currency, c.rows.length, c.revenue, c.cost, c.deduction, c.margin])).toEqual([
			['PLN', 2, 200000, 140000, 20000, 40000],
			['EUR', 1, 50050, 40000, 5005, 5045],
		]);
	});

	it('includes the last evening of the period and excludes the next midnight', () => {
		const orders = [order(pln, new Date(2026, 11, 31, 23, 59).getTime()), order(pln, new Date(2027, 0, 1).getTime())];
		expect(buildOrderReport(orders, december, 'loadDate', 0).currencies[0].rows.length).toBe(1);
	});

	it('uses the chosen date', () => {
		const item = order(pln);
		item.orderDetails.unloadDate = new Date(2027, 0, 2).getTime();
		expect(buildOrderReport([item], december, 'loadDate', 0).currencies.length).toBe(1);
		expect(buildOrderReport([item], december, 'unloadDate', 0).currencies.length).toBe(0);
	});

	it('reports missing amounts and dates, and skips standalone documents', () => {
		const report = buildOrderReport(
			[order({ ...pln, carrierFreight: '' }), order(pln, null), order(pln, undefined, { isDocOnly: true })],
			december,
			'loadDate',
			10,
		);
		expect(report.undated).toBe(1);
		expect(report.currencies.length).toBe(1);
		expect(report.currencies[0]).toEqual(jasmine.objectContaining({ incomplete: 1, revenue: 100000, cost: 0, margin: 90000 }));
	});

	it('has no margin without a percent', () => {
		expect(buildOrderReport([order(pln)], december, 'loadDate', null).currencies[0]).toEqual(
			jasmine.objectContaining({ revenue: 100000, cost: 70000, deduction: null, margin: null }),
		);
	});
});

describe('syncRows', () => {
	it('updates rows in place, keeping array, row identity and order', () => {
		const rows: any[] = [{ id: '2', name: 'b', old: 1 }, { id: '1', name: 'a' }];
		const [second] = rows;
		const result = syncRows(rows, [Object.freeze({ id: '1', name: 'a' }), Object.freeze({ id: '2', name: 'B' })] as any[]);
		expect(result).toBe(rows);
		expect(result[0]).toBe(second);
		expect(result[0]).toEqual({ id: '2', name: 'B' });
	});

	it('returns a new array of copies when a record is added, removed or replaced', () => {
		const rows = [{ id: '1' }, { id: '2' }];
		expect(syncRows(rows, [{ id: '1' }])).toEqual([{ id: '1' }]);
		const replaced = syncRows(rows, [{ id: '1' }, { id: '3' }]);
		expect(replaced).not.toBe(rows);
		expect(replaced).toEqual([{ id: '1' }, { id: '3' }]);
	});
});
