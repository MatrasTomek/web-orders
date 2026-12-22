import { Injectable } from '@angular/core';
import { AngularFirestore, AngularFirestoreCollection, DocumentReference } from '@angular/fire/compat/firestore';
import ICustomer from '../models/customer.model';
import { FieldChanges } from '../utils/object-path';
import { firstValueFrom, map, Observable } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class CustomerService {
	public customerCollection: AngularFirestoreCollection<ICustomer>;
	constructor(private db: AngularFirestore) {
		this.customerCollection = db.collection('customers');
	}

	createCustomer(customerData: ICustomer): Promise<DocumentReference<ICustomer>> {
		// const clientExists = await firstValueFrom(
		//   this.checkIfCustomerExistByVat(customerData)
		// );

		// if (clientExists) {
		//   throw Error;
		// }

		// this.checkIfCustomerExistByVat(customerData);

		return this.customerCollection.add(customerData);
	}

	private extractDigits(vat: string): string {
		return vat.replace(/\D/g, '');
	}

	async checkIfCustomerExistByVat(customerData: ICustomer) {
		const vatWithoutCountry = this.extractDigits(customerData.vat);
	}

	/** Only a complete answer of the server; see `OrderService.getOrders`. */
	public async getCustomers(): Promise<ICustomer[]> {
		const { docs } = await firstValueFrom(this.customerCollection.get({ source: 'server' }));
		return docs.map((doc) => ({ ...doc.data(), id: doc.id }));
	}

	public async editCustomer(id: string, customer: ICustomer) {
		return this.customerCollection.doc(id).update({
			adress: customer.adress,
			email: customer.email,
			name: customer.name,
			phone: customer.phone,
			vat: customer.vat,
		});
	}

	/** Writes only the given fields. */
	public async patchCustomer(id: string, changes: FieldChanges) {
		return this.customerCollection.doc(id).update(changes as Partial<ICustomer>);
	}

	// Temporaty fn to gest customer by vat
	public async getCustomer(vat: string) {
		const user1 = await this.db.collection('customers', (ref) => ref.where('vat', '==', vat));

		const user2 = await this.db.collection('customers', (ref) => ref.where('vat', '==', this.extractDigits(vat)));

		return new Promise<any>((resolve) => {
			user1.valueChanges().subscribe((user) => resolve(user));
		});
	}

	public async deleteCustomer(customerId: string) {
		return this.customerCollection.doc(customerId).delete();
	}

	//https://angularindepth.com/posts/1441/handling-realtime-data-storage-in-angular-using-firebase-cloud-firestore
}
// https://www.makeuseof.com/store-update-retrieve-data-from-firebase-database-in-angular/
