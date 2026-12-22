import { IDocumentRecord } from '../models/document-record.model';
import { IOrder } from '../models/order.model';
import { applyChanges, FieldChanges, getPath } from './object-path';

const COPIED_FIELDS = [
	'carrierDetails.name',
	'orderDetails.loadDate',
	'orderDetails.loadPlace',
	'orderDetails.unloadDate',
	'orderDetails.unloadPlace',
	'documentUrl',
	'isDocOnly',
];

/** The part of an order copied to its document record. Missing fields are left out, because Firestore rejects `undefined`. */
export function toDocumentRecord(order: IOrder): Partial<IDocumentRecord> {
	return recordChanges(Object.fromEntries(COPIED_FIELDS.map((field) => [field, getPath(order, field)])));
}

/** The same for a change of single fields; `{}` when none of them is copied. */
export function recordChanges(changes: FieldChanges): Partial<IDocumentRecord> {
	const copied = Object.entries(changes).filter(([field, value]) => COPIED_FIELDS.includes(field) && value !== undefined);
	return applyChanges({}, Object.fromEntries(copied));
}
