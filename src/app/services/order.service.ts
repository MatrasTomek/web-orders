import { Injectable } from '@angular/core';
import { AngularFirestore, AngularFirestoreCollection, DocumentReference } from '@angular/fire/compat/firestore';
import { IOrder } from '../models/order.model';
import { FieldChanges } from '../utils/object-path';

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
