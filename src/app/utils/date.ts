/** Dates are stored as milliseconds, but older records may hold an ISO string or a Firestore Timestamp. */
export function toDate(raw: any): Date | null {
	if (raw === null || raw === undefined || raw === '') {
		return null;
	}
	// A Timestamp that went through JSON, e.g. in the address of the order form, keeps only its fields.
	const value = typeof raw.seconds === 'number' ? raw.seconds * 1000 + Math.floor((raw.nanoseconds ?? 0) / 1e6) : raw;
	const date = typeof raw.toDate === 'function' ? raw.toDate() : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** Local date as `yyyy-MM-dd`, the value format of `<input type="date">`. */
export function toDateInputValue(raw: any): string {
	const date = toDate(raw);
	if (!date) {
		return '';
	}
	const pad = (value: number, length: number) => String(value).padStart(length, '0');
	return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** Turns `yyyy-MM-dd` into milliseconds, keeping the time of day of the value being replaced. */
export function fromDateInputValue(value: string, replaced?: any): number {
	const [year, month, day] = value.split('-').map(Number);
	const time = toDate(replaced);
	return new Date(year, month - 1, day, time?.getHours() ?? 0, time?.getMinutes() ?? 0).getTime();
}

/** Orders saved before October 2024 hold Timestamps, which the tables, filters and sorting cannot read. */
export function withDatesInMilliseconds<T extends { orderDetails: { loadDate: any; unloadDate: any } }>(order: T): T {
	if (!order.orderDetails) {
		return order;
	}
	const { loadDate, unloadDate } = order.orderDetails;
	return {
		...order,
		orderDetails: {
			...order.orderDetails,
			loadDate: toDate(loadDate)?.getTime() ?? null,
			unloadDate: toDate(unloadDate)?.getTime() ?? null,
		},
	};
}
