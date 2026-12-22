import { Injectable } from '@angular/core';
import { AngularFirestore, AngularFirestoreCollection } from '@angular/fire/compat/firestore';
import { firstValueFrom, from, map, timeout } from 'rxjs';
import { IOrder } from '../models/order.model';
import { withDatesInMilliseconds } from '../utils/date';
import { recordChanges, toDocumentRecord } from '../utils/document-record';
import { FieldChanges } from '../utils/object-path';
import { OrderNumberGeneratorService } from './order-number-generator.service';

type Batch = ReturnType<AngularFirestore['firestore']['batch']>;

@Injectable({
	providedIn: 'root',
})
export class OrderService {
	public orderCollection: AngularFirestoreCollection<IOrder>;
	constructor(
		private db: AngularFirestore,
		private orderNumbers: OrderNumberGeneratorService,
	) {
		this.orderCollection = db.collection('orders');
	}

	/** Only a complete answer of the server: offline or while saving, Firestore first reports whatever it has in memory. */
	public async getOrders(): Promise<IOrder[]> {
		const { docs } = await firstValueFrom(this.orderCollection.get({ source: 'server' }));
		return docs.map((doc) => withDatesInMilliseconds({ ...doc.data(), id: doc.id }));
	}

	/**
	 * Reserves the next order number of the year of the given date. Fails when the server does not answer.
	 * A reserved number is never given again, so it stays unused when the order is not saved in the end.
	 */
	public reserveOrderNumber(date: Date): Promise<string> {
		return firstValueFrom(from(this.reserve(date)).pipe(timeout(15000)));
	}

	private async reserve(date: Date): Promise<string> {
		const year = date.getFullYear();
		// Orders are checked too, because the counter does not know those numbered before it was introduced.
		const highestUsed = this.orderNumbers.highestNumber(await this.getOrderNumbers(), year);
		return this.orderNumbers.format(await this.increaseCounter(year, highestUsed), date);
	}

	/** The transaction makes sure that two users saving at the same moment get different numbers. */
	private async increaseCounter(year: number, highestUsed: number): Promise<number> {
		const counter = this.db.firestore.collection('counters').doc(`orders-${year}`);
		try {
			return await this.db.firestore.runTransaction(async (transaction) => {
				const last = (await transaction.get(counter)).data()?.['last'] ?? 0;
				const next = Math.max(last, highestUsed) + 1;
				transaction.set(counter, { last: next });
				return next;
			});
		} catch (error: any) {
			if (error?.code !== 'permission-denied') {
				throw error;
			}
			// The Firestore rules may not include the counters yet. Adding orders has to work anyway.
			console.warn('No access to the order counter, the number comes from the saved orders only.', error);
			return highestUsed + 1;
		}
	}

	/** Documents without an order have no number, so they are left out. */
	private getOrderNumbers(): Promise<(string | undefined)[]> {
		return firstValueFrom(
			this.db
				.collection<IOrder>('orders', (ref) => ref.where('orderNumber', '>', ''))
				.get({ source: 'server' })
				.pipe(map(({ docs }) => docs.map((doc) => doc.data().orderNumber))),
		);
	}

	public async createOrder(order: IOrder): Promise<{ id: string }> {
		const { id } = this.orders.doc();
		await this.write(
			(batch) => batch.set(this.orders.doc(id), order),
			(batch) => batch.set(this.records.doc(id), toDocumentRecord(order)),
		);
		return { id };
	}

	public async editOrder(id: string, order: IOrder): Promise<void> {
		await this.write(
			(batch) => batch.update(this.orders.doc(id), order),
			(batch) => batch.set(this.records.doc(id), toDocumentRecord(order), { merge: true }),
		);
	}

	/** Writes only the given fields; dot paths leave the other fields of a nested object untouched. */
	public async patchOrder(id: string, changes: FieldChanges): Promise<void> {
		const copied = recordChanges(changes);
		await this.write(
			(batch) => batch.update(this.orders.doc(id), changes),
			(batch) => Object.keys(copied).length && batch.set(this.records.doc(id), copied, { merge: true }),
		);
	}

	/** Used also by documents-only users, who may change nothing but the address of the file. */
	public async setDocumentUrl(id: string, documentUrl: string): Promise<void> {
		await this.write(
			(batch) => batch.update(this.orders.doc(id), { documentUrl }),
			(batch) => batch.set(this.records.doc(id), { documentUrl }, { merge: true }),
		);
	}

	public async deleteOrder(id: string): Promise<void> {
		await this.write(
			(batch) => batch.delete(this.orders.doc(id)),
			(batch) => batch.delete(this.records.doc(id)),
		);
	}

	private get orders() {
		return this.db.firestore.collection('orders');
	}

	/** Copies of the orders for the documents page, see `IDocumentRecord`. */
	private get records() {
		return this.db.firestore.collection('documents');
	}

	/** Saves an order together with its document record: both or none. */
	private async write(writeOrder: (batch: Batch) => unknown, writeRecord: (batch: Batch) => unknown): Promise<void> {
		const both = this.db.firestore.batch();
		writeOrder(both);
		writeRecord(both);
		try {
			await both.commit();
		} catch (error: any) {
			if (error?.code !== 'permission-denied') {
				throw error;
			}
			// The Firestore rules may not include the documents yet. Orders have to work anyway, and are copied later.
			const orderOnly = this.db.firestore.batch();
			writeOrder(orderOnly);
			await orderOnly.commit();
		}
	}
}
