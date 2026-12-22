import { of } from 'rxjs';
import { DocumentService } from './document.service';

describe('DocumentService', () => {
	const file = new File(['x'], 'skan.pdf');
	const user = { getIdToken: async () => 'token' };
	let post: jasmine.Spy;

	const upload = (unloadDate: unknown, loggedIn: object | null = user) =>
		new Promise<string>((resolve, reject) =>
			new DocumentService({ post } as any, { user: of(loggedIn) } as any)
				.uploadDocument(file, 'Trans Żak', unloadDate)
				.subscribe({ next: ({ url }) => resolve(url), error: reject }),
		);
	const sent = (field: string) => (post.calls.mostRecent().args[1] as FormData).get(field);

	beforeEach(() => (post = jasmine.createSpy('post').and.returnValue(of({ url: 'https://example.com/uploads/a.pdf' }))));

	it('sends the file with the login token, named by the carrier and the local day', async () => {
		expect(await upload(new Date(2026, 11, 10).getTime())).toBe('https://example.com/uploads/a.pdf');
		expect(sent('filename')).toBe('Trans__ak_2026-12-10');
		expect(sent('token')).toBe('token');
		expect((sent('file') as File).name).toBe('skan.pdf');
	});

	it('sends a file of an order without an unloading date', async () => {
		await upload(null);
		expect(sent('filename')).toBe('Trans__ak');
	});

	it('sends nothing without a logged-in user', async () => {
		await expectAsync(upload(1, null)).toBeRejected();
		expect(post).not.toHaveBeenCalled();
	});

	it('fails when the server returns no address', async () => {
		post.and.returnValue(of({ error: 'Brak dostępu' }));
		await expectAsync(upload(1)).toBeRejectedWithError('Brak dostępu');
	});
});
