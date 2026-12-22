const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

/**
 * Reads an amount stored or typed as text. Accepts a comma or a dot as the decimal separator and spaces between thousands.
 * Returns null when the text is not a number, so that callers never mistake bad data for zero.
 */
export function parseAmount(raw: unknown): number | null {
	if (typeof raw === 'number') {
		return Number.isFinite(raw) ? raw : null;
	}
	if (typeof raw !== 'string') {
		return null;
	}
	const compact = raw.replace(/\s/g, '');
	const normalized = compact.includes(',') ? compact.replace(/\./g, '').replace(',', '.') : compact;
	return PLAIN_NUMBER.test(normalized) ? Number(normalized) : null;
}

/** Sums are kept in integer cents, because adding decimal fractions drifts (0.1 + 0.2 !== 0.3). */
export function toCents(amount: number): number {
	return Math.round(Number((amount * 100).toPrecision(15)));
}

const formatter = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true });

export function formatCents(cents: number | null | undefined): string {
	return cents == null ? '—' : formatter.format(cents / 100);
}
