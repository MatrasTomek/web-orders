import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { filter, map, take } from 'rxjs/operators';

/** Lets in only users with full access. */
@Injectable({
	providedIn: 'root',
})
export class AuthGuard implements CanActivate {
	constructor(
		private auth: AuthService,
		private router: Router,
	) {}

	canActivate() {
		return this.auth.access$.pipe(
			filter((access) => access !== 'pending'),
			take(1),
			map((access) => access === 'full' || this.router.parseUrl(access === 'docs' ? '/docs' : '/')),
		);
	}
}
