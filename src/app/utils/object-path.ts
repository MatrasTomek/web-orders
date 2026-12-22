/** Field changes keyed by dot path, e.g. `{ 'orderDetails.loadPlace': 'Berlin' }` — the format Firestore `update()` accepts. */
export type FieldChanges = Record<string, unknown>;

export function getPath(obj: any, path: string): any {
	return path.split('.').reduce((current, key) => (current == null ? undefined : current[key]), obj);
}

/** Returns a copy of `obj` with `path` set; objects outside the path are shared, not cloned. */
export function setPath<T>(obj: T, path: string, value: unknown): T {
	const [key, ...rest] = path.split('.');
	const source = (obj ?? {}) as Record<string, unknown>;
	return { ...source, [key]: rest.length ? setPath(source[key], rest.join('.'), value) : value } as T;
}

export function applyChanges<T>(obj: T, changes: FieldChanges): T {
	return Object.entries(changes).reduce((result, [path, value]) => setPath(result, path, value), obj);
}

/** Returns a copy of `obj` without the field at `path`. */
export function removePath<T>(obj: T, path: string): T {
	const [key, ...rest] = path.split('.');
	const copy = { ...obj } as Record<string, unknown>;
	if (!rest.length) {
		delete copy[key];
	} else if (copy[key] != null) {
		copy[key] = removePath(copy[key], rest.join('.'));
	}
	return copy as T;
}
