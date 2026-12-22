import { Action } from '@ngrx/store';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { Actions } from '@ngrx/effects';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { PrintService } from 'src/app/services/print.service';
import { loadOrdersFailure } from 'src/app/store/actions/order.actions';
import { periodRange } from 'src/app/utils/report-period';
import { buildOrderReport } from 'src/app/utils/order-report';
import { ReportsPageComponent } from './reports-page.component';
import { buildReportHtml } from './report-print';

const order = (day: Date, isFrachtPln: boolean, extra: object = {}): any => ({
	orderNumber: '1/GRU/2026',
	clientDetails: { name: '<b>Klient</b>' },
	carrierDetails: { name: 'Przewoźnik' },
	orderDetails: { loadDate: day.getTime(), loadPlace: 'A', unloadPlace: 'B' },
	conditions: { isFrachtPln, customerFreight: '1000', carrierFreight: '700' },
	...extra,
});

describe('ReportsPageComponent', () => {
	let component: ReportsPageComponent;
	let print: jasmine.Spy;

	beforeEach(() => {
		jasmine.clock().install().mockDate(new Date(2026, 11, 22));
		print = jasmine.createSpy('print').and.returnValue(true);
		const orders = [order(new Date(2026, 11, 1), true), order(new Date(2026, 11, 31, 22), false), order(new Date(2026, 10, 30), true)];
		TestBed.configureTestingModule({
			providers: [
				ReportsPageComponent,
				provideMockStore({ initialState: { orders: { orders, loading: false }, settings: { marginPercent: 5 } } }),
				{ provide: Actions, useValue: new Subject<Action>() },
				{ provide: PrintService, useValue: { print } },
			],
		});
		component = TestBed.inject(ReportsPageComponent);
		component.ngOnInit();
	});

	afterEach(() => jasmine.clock().uninstall());

	const counts = () => component.report?.currencies.map(({ currency, rows }) => `${currency}:${rows.length}`);

	it('starts with the current calendar month, one summary per currency', () => {
		expect(component.label).toBe('grudzień 2026');
		expect(counts()).toEqual(['PLN:1', 'EUR:1']);
	});

	it('moves between periods', () => {
		component.shift(-1);
		expect(component.label).toBe('listopad 2026');
		expect(counts()).toEqual(['PLN:1']);
		component.setKind('year');
		expect(counts()).toEqual(['PLN:2', 'EUR:1']);
	});

	it('takes over the shown period as a custom range and rejects a reversed one', () => {
		component.setKind('custom');
		expect([component.from, component.to]).toEqual(['2026-12-01', '2026-12-31']);
		expect(counts()).toEqual(['PLN:1', 'EUR:1']);
		component.to = '2026-11-01';
		component.refresh();
		expect(component.range).toBeNull();
		expect(component.report).toBeNull();
	});

	it('tells the user when the print window is blocked', () => {
		print.and.returnValue(false);
		component.print();
		expect(component.printBlocked).toBeTrue();
	});

	it('ignores a year that is still being typed', () => {
		['0002-12-22', '0202-12-22', ''].forEach((value) => component.setAnchor(value));
		expect(component.label).toBe('grudzień 2026');
		component.setAnchor('2025-03-05');
		expect(component.label).toBe('marzec 2025');
	});

	it('tells a failed load from an empty period', () => {
		(TestBed.inject(Actions) as unknown as Subject<Action>).next(loadOrdersFailure({ error: 'denied' }));
		expect(component.ordersFailed).toBeTrue();
	});

	it('reloads data when opened', () => {
		const store = TestBed.inject(MockStore);
		const dispatch = spyOn(store, 'dispatch');
		component.ngOnInit();
		expect(dispatch).toHaveBeenCalledTimes(2);
	});
});

describe('buildReportHtml', () => {
	it('prints totals per currency and escapes text from orders', () => {
		const range = periodRange('month', new Date(2026, 11, 1));
		const orders = [order(new Date(2026, 11, 1), true), order(new Date(2026, 11, 2), false)];
		const html = buildReportHtml({
			label: 'grudzień 2026',
			range,
			dateField: 'loadDate',
			percent: 2.5,
			report: buildOrderReport(orders, range, 'loadDate', 2.5),
			printedAt: new Date(2026, 11, 22),
		});
		const content = new DOMParser().parseFromString(html, 'text/html');
		expect(content.querySelector('td b')).toBeNull();
		expect(content.body.textContent).toContain('<b>Klient</b>');
		expect(content.body.textContent).toContain('01.12.2026 – 31.12.2026');
		expect(content.body.textContent).toContain('Potrącenie (2,5%)');
		expect(content.body.textContent).toContain('Razem PLN');
		expect(content.body.textContent).toContain('Razem EUR');
		expect(content.body.textContent).toContain('275,00');
	});
});

describe('a report without the percent', () => {
	it('explains the missing profit in the print', () => {
		const range = periodRange('month', new Date(2026, 11, 1));
		const report = buildOrderReport([order(new Date(2026, 11, 1), true)], range, 'loadDate', null);
		const html = buildReportHtml({ label: '', range, dateField: 'loadDate', percent: null, report, printedAt: new Date() });
		expect(html).toContain('zysk nie jest policzony');
	});
});

describe('PrintService', () => {
	it('writes the document and reports a blocked window', () => {
		const printWindow = { document: { write: jasmine.createSpy(), close: () => {} }, focus: () => {}, print: () => {}, close: () => {} };
		const open = spyOn(window, 'open').and.returnValue(printWindow as any);
		const service = new PrintService();
		expect(service.print('<p>x</p>')).toBeTrue();
		expect(printWindow.document.write).toHaveBeenCalledWith('<p>x</p>');
		open.and.returnValue(null);
		expect(service.print('')).toBeFalse();
	});
});
