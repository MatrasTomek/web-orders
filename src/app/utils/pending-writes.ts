import { applyChanges, FieldChanges, getPath, removePath, setPath } from './object-path';

interface PendingField {
	/** Last value confirmed by the server. */
	confirmed: unknown;
	/** Writes of this field still waiting for an answer. */
	count: number;
}

/** Fields being saved, keyed by record id and field path. */
export type PendingWrites = Record<string, PendingField>;

export interface Records<T> {
	items: T[];
	pending: PendingWrites;
}

type WithId = { id?: string };

const keyOf = (id: string, path: string) => `${id}|${path}`;

function updateItem<T extends WithId>(items: T[], id: string, update: (item: T) => T): T[] {
	return items.map((item) => (item.id === id ? update(item) : item));
}

/** Shows the change at once and remembers the confirmed value it replaces. */
export function startWrite<T extends WithId>({ items, pending }: Records<T>, id: string, changes: FieldChanges): Records<T> {
	const item = items.find((candidate) => candidate.id === id);
	if (!item) {
		return { items, pending };
	}
	const next = { ...pending };
	for (const path of Object.keys(changes)) {
		const key = keyOf(id, path);
		next[key] = next[key] ? { ...next[key], count: next[key].count + 1 } : { confirmed: getPath(item, path), count: 1 };
	}
	return { items: updateItem(items, id, (current) => applyChanges(current, changes)), pending: next };
}

/** After the last answer for a field, shows its confirmed value, whichever of the overlapping writes failed. */
export function finishWrite<T extends WithId>(
	{ items, pending }: Records<T>,
	id: string,
	changes: FieldChanges,
	succeeded: boolean,
): Records<T> {
	const next = { ...pending };
	const settled: [string, unknown][] = [];
	for (const [path, value] of Object.entries(changes)) {
		const key = keyOf(id, path);
		const field = next[key];
		if (!field) {
			continue;
		}
		const confirmed = succeeded ? value : field.confirmed;
		if (field.count > 1) {
			next[key] = { confirmed, count: field.count - 1 };
		} else {
			delete next[key];
			settled.push([path, confirmed]);
		}
	}
	const settle = (current: T) =>
		settled.reduce(
			// Firestore rejects `undefined`, so a field that did not exist must disappear again.
			(result, [path, value]) => (value === undefined ? removePath(result, path) : setPath(result, path, value)),
			current,
		);
	return { items: updateItem(items, id, settle), pending: next };
}

/**
 * Merges a saved full record, as Firestore `update()` does. Writes are confirmed in the order they were made, so a field still
 * pending here was edited after the full record had been sent, and keeps its newer value.
 */
export function mergeSaved<T extends WithId>({ items, pending }: Records<T>, id: string, saved: T): Records<T> {
	const next = { ...pending };
	const merge = (current: T) => {
		const prefix = keyOf(id, '');
		return Object.keys(pending)
			.filter((key) => key.startsWith(prefix))
			.reduce(
				(result, key) => {
					const path = key.slice(prefix.length);
					next[key] = { ...pending[key], confirmed: getPath(result, path) };
					return setPath(result, path, getPath(current, path));
				},
				{ ...current, ...saved },
			);
	};
	return { items: updateItem(items, id, merge), pending: next };
}
