import { firstValueFrom, from, Observable } from 'rxjs';
import { Access } from '../services/auth.service';
import { AuthGuard } from './auth.guard';
import { DocsModeGuard } from './docs-mode.guard';

describe('guards', () => {
	const router = { parseUrl: (url: string) => url } as any;
	const result = (guard: { canActivate(): Observable<unknown> }) => firstValueFrom(guard.canActivate());
	const auth = (...access: Access[]) => ({ access$: from(access) }) as any;

	it('AuthGuard waits for the access check and lets in only users with full access', async () => {
		expect(await result(new AuthGuard(auth('pending', 'full'), router))).toBe(true);
		expect(await result(new AuthGuard(auth('pending', 'docs'), router))).toBe('/docs' as any);
		expect(await result(new AuthGuard(auth('none'), router))).toBe('/' as any);
		expect(await result(new AuthGuard(auth('pending', 'blocked'), router))).toBe('/' as any);
	});

	it('DocsModeGuard keeps only documents-only users away', async () => {
		expect(await result(new DocsModeGuard(auth('pending', 'docs'), router))).toBe('/docs' as any);
		expect(await result(new DocsModeGuard(auth('pending', 'full'), router))).toBe(true);
		expect(await result(new DocsModeGuard(auth('none'), router))).toBe(true);
	});
});
