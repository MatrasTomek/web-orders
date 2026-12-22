import { Component, OnDestroy, OnInit } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { combineLatest, Subject, takeUntil } from 'rxjs';
import { IOrder } from 'src/app/models/order.model';
import { PrintService } from 'src/app/services/print.service';
import { loadOrders, loadOrdersFailure } from 'src/app/store/actions/order.actions';
import { loadSettings, loadSettingsFailure } from 'src/app/store/actions/settings.actions';
import { selectAllOrders, selectOrdersLoading } from 'src/app/store/selectors/order.selectors';
import { selectMarginPercent } from 'src/app/store/selectors/settings.selectors';
import { fromDateInputValue, toDateInputValue } from 'src/app/utils/date';
import { dateValidator } from 'src/app/utils/cell-validators';
import { formatCents, formatPercent } from 'src/app/utils/money';
import { buildOrderReport, OrderReport, ReportDateField } from 'src/app/utils/order-report';
import {
	customRange,
	DateRange,
	formatDate,
	PeriodKind,
	periodLabel,
	periodRange,
	PERIOD_OPTIONS,
	rangeLabel,
	shiftAnchor,
} from 'src/app/utils/report-period';
import { buildReportHtml } from './report-print';

@Component({
	selector: 'app-reports-page',
	templateUrl: './reports-page.component.html',
	styleUrls: ['./reports-page.component.scss'],
})
export class ReportsPageComponent implements OnInit, OnDestroy {
	readonly periodOptions = PERIOD_OPTIONS;
	readonly formatCents = formatCents;
	readonly formatDate = formatDate;
	readonly formatPercent = formatPercent;
	readonly rangeLabel = rangeLabel;

	kind: PeriodKind = 'month';
	dateField: ReportDateField = 'loadDate';
	/** Any day of the shown calendar period. */
	anchor = new Date();
	/** Ends of a custom range as `yyyy-MM-dd`. */
	from = '';
	to = '';

	/** Null when the custom range is incomplete or reversed. */
	range: DateRange | null = null;
	report: OrderReport | null = null;
	marginPercent: number | null = null;
	loading = false;
	ordersFailed = false;
	percentFailed = false;
	printBlocked = false;

	private orders: IOrder[] = [];
	private destroy$ = new Subject<void>();

	constructor(private store: Store, private actions$: Actions, private printService: PrintService) {}

	get label(): string {
		return this.range ? periodLabel(this.kind, this.range) : '';
	}

	get anchorValue(): string {
		return toDateInputValue(this.anchor);
	}

	ngOnInit() {
		combineLatest([
			this.store.select(selectAllOrders),
			this.store.select(selectMarginPercent),
			this.store.select(selectOrdersLoading),
		])
			.pipe(takeUntil(this.destroy$))
			.subscribe(([orders, percent, loading]) => {
				this.orders = orders;
				this.marginPercent = percent;
				this.loading = loading && orders.length === 0;
				this.refresh();
			});

		this.actions$
			.pipe(ofType(loadSettingsFailure, loadOrdersFailure), takeUntil(this.destroy$))
			.subscribe(({ type }) => {
				if (type === loadOrdersFailure.type) {
					this.ordersFailed = true;
				} else {
					this.percentFailed = true;
				}
			});

		this.store.dispatch(loadOrders());
		this.store.dispatch(loadSettings());
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.destroy$.complete();
	}

	setKind(kind: PeriodKind) {
		if (kind === 'custom' && this.range) {
			// Start from the period shown so far.
			this.from = toDateInputValue(this.range.start);
			this.to = toDateInputValue(new Date(this.range.end.getTime() - 1));
		} else if (this.kind === 'custom' && this.range) {
			this.anchor = this.range.start;
		}
		this.kind = kind;
		this.refresh();
	}

	setAnchor(value: string) {
		// While a year is being typed, the browser reports dates such as 0002-12-22. Reacting would overwrite the field.
		if (!dateValidator(value)) {
			this.anchor = new Date(fromDateInputValue(value));
			this.refresh();
		}
	}

	shift(step: 1 | -1) {
		if (this.kind !== 'custom') {
			this.anchor = shiftAnchor(this.kind, this.anchor, step);
			this.refresh();
		}
	}

	refresh() {
		this.range = this.currentRange();
		this.report = this.range && buildOrderReport(this.orders, this.range, this.dateField, this.marginPercent);
	}

	print() {
		if (!this.range || !this.report) {
			return;
		}
		this.printBlocked = !this.printService.print(
			buildReportHtml({
				label: this.label,
				range: this.range,
				dateField: this.dateField,
				percent: this.marginPercent,
				report: this.report,
				printedAt: new Date(),
			}),
		);
	}

	private currentRange(): DateRange | null {
		if (this.kind !== 'custom') {
			return periodRange(this.kind, this.anchor);
		}
		return this.from && this.to
			? customRange(new Date(fromDateInputValue(this.from)), new Date(fromDateInputValue(this.to)))
			: null;
	}
}
