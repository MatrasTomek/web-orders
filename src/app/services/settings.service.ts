import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { firstValueFrom } from 'rxjs';
import IUser from '../models/user.model';

/** Settings of the logged-in user, kept in their own `users/{uid}` document. */
@Injectable({
	providedIn: 'root',
})
export class SettingsService {
	constructor(private auth: AngularFireAuth, private db: AngularFirestore) {}

	/** 0 when the user has not set the percent yet. */
	async getMarginPercent(): Promise<number> {
		const doc = await firstValueFrom((await this.userDocument()).get());
		return doc.data()?.marginPercent ?? 0;
	}

	async saveMarginPercent(marginPercent: number): Promise<void> {
		await (await this.userDocument()).set({ marginPercent } as IUser, { merge: true });
	}

	private async userDocument() {
		const user = await firstValueFrom(this.auth.user);
		if (!user) {
			throw new Error('User is not logged in');
		}
		return this.db.collection<IUser>('users').doc(user.uid);
	}
}
