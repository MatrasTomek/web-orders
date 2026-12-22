import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { filter, map, take } from 'rxjs/operators';

/** Keeps users limited to the documents out of pages that are otherwise open, also to logged-out users. */
@Injectable({
	providedIn: 'root',
})
export class DocsModeGuard implements CanActivate {
	constructor(
		private auth: AuthService,
		private router: Router,
	) {}

	canActivate() {
		return this.auth.access$.pipe(
			filter((access) => access !== 'pending'),
			take(1),
			map((access) => access !== 'docs' || this.router.parseUrl('/docs')),
		);
	}
}
