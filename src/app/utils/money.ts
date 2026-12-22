const WITH_DOT = /^-?\d+(\.\d+)?$/;
// With a decimal comma, dots may only separate thousands.
const WITH_COMMA = /^-?(\d+|\d{1,3}(\.\d{3})+),\d+$/;

/** Reads a decimal number typed with a comma or a dot. Returns null when the text is not a number. */
export function parseDecimal(raw: unknown): number | null {
	if (typeof raw === 'number') {
		return Number.isFinite(raw) ? raw : null;
	}
	if (typeof raw !== 'string') {
		return null;
	}
	const compact = raw.replace(/\s/g, '');
	if (WITH_COMMA.test(compact)) {
		return Number(compact.replace(/\./g, '').replace(',', '.'));
	}
	return WITH_DOT.test(compact) ? Number(compact) : null;
}

/**
 * Reads an amount of money. Text with more than two decimals gives null, because `1.200` is most likely 1200 and not 1.20:
 * callers show it as incorrect instead of counting a wrong amount.
 */
export function parseAmount(raw: unknown): number | null {
	return typeof raw === 'string' && /[.,]\d{3,}$/.test(raw.replace(/\s/g, '')) ? null : parseDecimal(raw);
}

export function formatPercent(percent: number): string {
	return `${percent.toLocaleString('pl-PL', { maximumFractionDigits: 10 })}%`;
}

/** Sums are kept in integer cents, because adding decimal fractions drifts (0.1 + 0.2 !== 0.3). */
export function toCents(amount: number): number {
	return Math.round(Number((amount * 100).toPrecision(15)));
}

const formatter = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true });

export function formatCents(cents: number | null | undefined): string {
	return cents == null ? '—' : formatter.format(cents / 100);
}
