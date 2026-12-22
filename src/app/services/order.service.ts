import { Injectable } from '@angular/core';
import { AngularFirestore, AngularFirestoreCollection, DocumentReference } from '@angular/fire/compat/firestore';
import { firstValueFrom, from, map, timeout } from 'rxjs';
import { IOrder } from '../models/order.model';
import { toDate } from '../utils/date';
import { FieldChanges } from '../utils/object-path';
import { OrderNumberGeneratorService } from './order-number-generator.service';

@Injectable({
	providedIn: 'root',
})
export class OrderService {
	public orderCollection: AngularFirestoreCollection<IOrder>;
	constructor(private db: AngularFirestore, private orderNumbers: OrderNumberGeneratorService) {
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

	createOrder(orderData: IOrder): Promise<DocumentReference<IOrder>> {
		return this.orderCollection.add(orderData);
	}

	public async editOrder(id: string, order: IOrder) {
		return this.orderCollection.doc(id).update(order);
	}

	/** Writes only the given fields; dot paths leave the other fields of a nested object untouched. */
	public async patchOrder(id: string, changes: FieldChanges) {
		return this.orderCollection.doc(id).update(changes as Partial<IOrder>);
	}

	public async deleteOrder(orderId: string) {
		return this.orderCollection.doc(orderId).delete();
	}
}

/** Orders saved before October 2024 hold Timestamps, which the tables, filters and sorting cannot read. */
function withDatesInMilliseconds(order: IOrder): IOrder {
	if (!order.orderDetails) {
		return order;
	}
	const { loadDate, unloadDate } = order.orderDetails;
	return {
		...order,
		orderDetails: { ...order.orderDetails, loadDate: toDate(loadDate)?.getTime() ?? null, unloadDate: toDate(unloadDate)?.getTime() ?? null },
	};
}
