import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { firstValueFrom } from 'rxjs';
import { IDocumentRecord } from '../models/document-record.model';
import { IOrder } from '../models/order.model';
import { withDatesInMilliseconds } from '../utils/date';
import { toDocumentRecord } from '../utils/document-record';

/** Orders copied in one transaction. */
const PART_SIZE = 100;

/** The `documents` collection. Records of orders are written by `OrderService`, together with the order. */
@Injectable({
	providedIn: 'root',
})
export class DocumentRecordService {
	private ordersCopied = false;

	constructor(private db: AngularFirestore) {}

	public async getRecords(): Promise<IDocumentRecord[]> {
		const { docs } = await firstValueFrom(this.db.collection<IDocumentRecord>('documents').get({ source: 'server' }));
		return docs.map((doc) => withDatesInMilliseconds({ ...doc.data(), id: doc.id }));
	}

	/** Adds a document without an order. */
	public async addRecord(record: IDocumentRecord): Promise<string> {
		return (await this.db.collection<IDocumentRecord>('documents').add(record)).id;
	}

	/** Replaces the file of a document without an order. */
	public async setDocumentUrl(id: string, documentUrl: string): Promise<void> {
		await this.db.collection<IDocumentRecord>('documents').doc(id).update({ documentUrl });
	}

	/**
	 * Copies the orders saved before the `documents` collection existed. Done once for the whole database, by the first user with
	 * full access; an interrupted copying starts again at the next loading of orders. The orders themselves are not changed.
	 */
	public async copyOrders(orders: IOrder[]): Promise<void> {
		if (this.ordersCopied) {
			return;
		}
		const { firestore } = this.db;
		const marker = firestore.collection('migrations').doc('documents');
		if (!(await marker.get({ source: 'server' })).exists) {
			for (let start = 0; start < orders.length; start += PART_SIZE) {
				await this.copyPart(orders.slice(start, start + PART_SIZE).map(({ id }) => id!));
			}
			await marker.set({ done: true });
		}
		this.ordersCopied = true;
	}

	/** Reads the orders again, because they may have been changed or deleted since they were loaded. */
	private async copyPart(ids: string[]): Promise<void> {
		const { firestore } = this.db;
		await firestore.runTransaction(async (transaction) => {
			const read = (collection: string) => Promise.all(ids.map((id) => transaction.get(firestore.collection(collection).doc(id))));
			const [orders, records] = await Promise.all([read('orders'), read('documents')]);
			orders.forEach((snapshot, index) => {
				const order = snapshot.data() as IOrder | undefined;
				// A copied document without an order lives on in its record only, which may have a newer file by now.
				if (order && !(order.isDocOnly && records[index].exists)) {
					transaction.set(records[index].ref, toDocumentRecord(withDatesInMilliseconds(order)), { merge: true });
				}
			});
		});
	}
}
