/**
 * Brings table rows up to date with the store. When the records are the same, the existing row objects are updated in place:
 * giving p-table a new array makes it filter again and jump to the first page, which would happen after every cell edit.
 */
export function syncRows<T extends { id?: string }>(rows: T[], incoming: T[]): T[] {
	const byId = new Map(incoming.map((item) => [item.id, item]));
	const sameRecords = rows.length > 0 && rows.length === byId.size && incoming.length === byId.size && rows.every((row) => byId.has(row.id));
	if (!sameRecords) {
		return incoming.map((item) => ({ ...item }));
	}
	for (const row of rows) {
		const next = byId.get(row.id)!;
		Object.keys(row)
			.filter((key) => !(key in next))
			.forEach((key) => delete (row as any)[key]);
		Object.assign(row, next);
	}
	return rows;
}
