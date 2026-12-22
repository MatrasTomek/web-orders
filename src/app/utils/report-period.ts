export type PeriodKind = 'month' | 'week' | 'quarter' | 'year' | 'custom';

/** Local time range; `end` is exclusive, so the last day counts in full. */
export interface DateRange {
	start: Date;
	end: Date;
}

export const PERIOD_OPTIONS: { value: PeriodKind; label: string }[] = [
	{ value: 'month', label: 'Miesiąc' },
	{ value: 'week', label: 'Tydzień' },
	{ value: 'quarter', label: 'Kwartał' },
	{ value: 'year', label: 'Rok' },
	{ value: 'custom', label: 'Własny zakres' },
];

/** The calendar period containing `anchor`. A custom range has no calendar period: use `customRange`. */
export function periodRange(kind: Exclude<PeriodKind, 'custom'>, anchor: Date): DateRange {
	const year = anchor.getFullYear();
	const month = anchor.getMonth();
	switch (kind) {
		case 'week': {
			const monday = anchor.getDate() - ((anchor.getDay() + 6) % 7);
			return { start: new Date(year, month, monday), end: new Date(year, month, monday + 7) };
		}
		case 'month':
			return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) };
		case 'quarter': {
			const first = month - (month % 3);
			return { start: new Date(year, first, 1), end: new Date(year, first + 3, 1) };
		}
		case 'year':
			return { start: new Date(year, 0, 1), end: new Date(year + 1, 0, 1) };
	}
}

/** Whole days from `from` to `to`, both included. Null when the dates are in the wrong order. */
export function customRange(from: Date, to: Date): DateRange | null {
	const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
	const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1);
	return start < end ? { start, end } : null;
}

/** An anchor in the next (`step` 1) or previous (`step` -1) period. */
export function shiftAnchor(kind: Exclude<PeriodKind, 'custom'>, anchor: Date, step: 1 | -1): Date {
	const { start, end } = periodRange(kind, anchor);
	return step === 1 ? end : new Date(start.getFullYear(), start.getMonth(), start.getDate() - 1);
}

export function periodLabel(kind: PeriodKind, range: DateRange): string {
	const { start } = range;
	switch (kind) {
		case 'month':
			return start.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });
		case 'quarter':
			return `${['I', 'II', 'III', 'IV'][start.getMonth() / 3]} kwartał ${start.getFullYear()}`;
		case 'year':
			return `${start.getFullYear()} rok`;
		default:
			return rangeLabel(range);
	}
}

export function rangeLabel({ start, end }: DateRange): string {
	const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
	return `${formatDate(start)} – ${formatDate(lastDay)}`;
}

export function formatDate(date: Date | null): string {
	return date ? date.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
}
