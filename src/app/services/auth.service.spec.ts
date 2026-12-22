import { of, Subject, throwError } from 'rxjs';
import { Access, AuthService } from './auth.service';

describe('AuthService', () => {
	let user$: Subject<{ uid: string } | null>;
	let userDocument: jasmine.Spy;
	let service: AuthService;
	let access: Access[];

	const settle = () => new Promise((resolve) => setTimeout(resolve));

	beforeEach(() => {
		user$ = new Subject();
		userDocument = jasmine.createSpy('get').and.returnValue(of({ data: () => ({}) }));
		const db = { collection: () => ({ doc: () => ({ get: userDocument }) }) };
		service = new AuthService({ user: user$, signOut: async () => void setTimeout(() => user$.next(null)) } as any, db as any);
		access = [];
		service.access$.subscribe((value) => access.push(value));
	});

	it('limits a documents-only user also after a page reload', async () => {
		userDocument.and.returnValue(of({ data: () => ({ docsOnly: true }) }));
		user$.next({ uid: '1' });
		await settle();
		expect(access).toEqual(['pending', 'docs']);
	});

	it('gives a regular user full access, unless they logged in to the documents', async () => {
		user$.next({ uid: '1' });
		await settle();
		service.setDocsMode(true);
		await service.logOut(new Event('click'));
		await settle();
		user$.next({ uid: '1' });
		await settle();
		expect(access).toEqual(['pending', 'full', 'docs', 'none', 'pending', 'full']);
	});

	it('opens nothing to an account nobody has given access to', async () => {
		userDocument.and.returnValue(of({ data: () => undefined }));
		user$.next({ uid: 'stranger' });
		await settle();
		service.setDocsMode(true);
		expect(access).toEqual(['pending', 'blocked']);
	});

	it('does not check the access again when the same user is reported again', async () => {
		user$.next({ uid: '1' });
		await settle();
		user$.next({ uid: '1' });
		await settle();
		expect(access).toEqual(['pending', 'full']);
	});

	it('does not lock a user out when their document cannot be read', async () => {
		spyOn(console, 'error');
		userDocument.and.returnValue(throwError(() => new Error('denied')));
		user$.next({ uid: '1' });
		await settle();
		expect(access).toEqual(['pending', 'full']);
	});
});
