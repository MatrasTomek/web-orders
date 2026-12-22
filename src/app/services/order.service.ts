import { Injectable } from '@angular/core';
import { AngularFirestore, AngularFirestoreCollection, DocumentReference } from '@angular/fire/compat/firestore';
import { IOrder } from '../models/order.model';
import { FieldChanges } from '../utils/object-path';
import { map, Observable, timeout } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class OrderService {
	public orderCollection: AngularFirestoreCollection<IOrder>;
	constructor(private db: AngularFirestore) {
		this.orderCollection = db.collection('orders');
	}

	public async getOrders() {
		return new Promise<any>((resolve, reject) => {
			this.orderCollection.valueChanges({ idField: 'id' }).subscribe({ next: (orders) => resolve(orders), error: reject });
		});
	}

	/**
	 * Fails when the server does not answer. The filter is needed: for the same query as in `getOrders`, Firestore answers
	 * from its open listener, which may be out of date after the connection was lost.
	 */
	public getOrderNumbers(): Observable<(string | undefined)[]> {
		return this.db
			.collection<IOrder>('orders', (ref) => ref.where('orderNumber', '>', ''))
			.get({ source: 'server' })
			.pipe(
				timeout(15000),
				map(({ docs }) => docs.map((doc) => doc.data().orderNumber)),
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
		this.orderCollection.doc(orderId).delete();
	}
}
