import { Injectable } from '@angular/core';
import IUser from '../models/user.model';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore, AngularFirestoreCollection } from '@angular/fire/compat/firestore';
import { BehaviorSubject, combineLatest, from, Observable, of } from 'rxjs';
import { catchError, distinctUntilChanged, map, shareReplay, startWith, switchMap, tap } from 'rxjs/operators';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { environment } from 'src/environments/environment';

/**
 * `pending`: logged in, but the access is not known yet.
 * `blocked`: an account without a `users/{uid}` document. Anybody can create one through the public Firebase API, so it opens nothing.
 */
export type Access = 'none' | 'pending' | 'blocked' | 'docs' | 'full';

@Injectable({
	providedIn: 'root',
})
export class AuthService {
	public usersCollection: AngularFirestoreCollection<IUser>;
	public isAuthenticated$: Observable<boolean>;
	/** What the current user may see. The data itself must be protected by the Firestore rules. */
	public access$: Observable<Access>;
	/** Set by a login to the documents, also of a user with full access; lasts until logout or page reload. */
	private docsMode$ = new BehaviorSubject<boolean>(false);

	constructor(
		private auth: AngularFireAuth,
		private db: AngularFirestore,
	) {
		this.usersCollection = db.collection('users');
		this.isAuthenticated$ = auth.user.pipe(map((user) => !!user));
		this.access$ = combineLatest([
			auth.user.pipe(
				map((user) => user?.uid),
				// The same user may be reported again, and `pending` would close the page they are working on.
				distinctUntilChanged(),
				switchMap((uid) => (uid ? this.userAccess(uid) : of<Access>('none'))),
			),
			this.docsMode$,
		]).pipe(
			map(([access, docsMode]) => (access === 'full' && docsMode ? 'docs' : access)),
			distinctUntilChanged(),
			// Not in `logOut`, because a session may also end elsewhere, e.g. in another tab.
			tap((access) => access === 'none' && this.docsMode$.next(false)),
			shareReplay(1),
		);
	}

	public async getUserData(uid: string): Promise<IUser | null> {
		const doc = await this.usersCollection.doc(uid).get().toPromise();
		return (doc?.data() as IUser) ?? null;
	}

	private userAccess(uid: string): Observable<Access> {
		return from(this.getUserData(uid)).pipe(
			map((user): Access => (!user ? 'blocked' : user.docsOnly ? 'docs' : 'full')),
			// Must not lock everyone out, e.g. when the Firestore rules do not let users read their own document.
			catchError((error) => {
				console.error(error);
				return of<Access>('full');
			}),
			startWith<Access>('pending'),
		);
	}

	public async createDocsUser(email: string, password: string) {
		const appName = `docs-temp-${Date.now()}`;
		const tempApp = initializeApp(environment.firebase, appName);
		const tempAuth = getAuth(tempApp);
		try {
			const userCredential = await createUserWithEmailAndPassword(tempAuth, email, password);
			await this.usersCollection.doc(userCredential.user.uid).set({
				name: email,
				email: email,
				phone: '',
				docsOnly: true,
			});
		} finally {
			await deleteApp(tempApp);
		}
	}

	public setDocsMode(value: boolean) {
		this.docsMode$.next(value);
	}

	public async logOut($event: Event) {
		$event.preventDefault();
		await this.auth.signOut();
	}
}
