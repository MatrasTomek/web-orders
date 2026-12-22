import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { defer, firstValueFrom, Observable, throwError } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { toDateInputValue } from '../utils/date';

/** The reason given by the server, or a general message when there is none, e.g. without a connection. */
export function uploadErrorMessage(error: any): string {
	const reason = error?.error?.error;
	return typeof reason === 'string' ? `${reason}.` : 'Błąd podczas przesyłania pliku. Spróbuj ponownie.';
}

@Injectable({ providedIn: 'root' })
export class DocumentService {
	constructor(private http: HttpClient, private auth: AngularFireAuth) {}

	/** The server adds a random part to the name, so no file replaces another one. */
	uploadDocument(file: File, carrierName: string, unloadDate: any): Observable<{ url: string }> {
		const safeName = carrierName.replace(/[^a-zA-Z0-9]/g, '_');
		return defer(() => this.loginToken()).pipe(
			mergeMap((token) => {
				const formData = new FormData();
				formData.append('file', file);
				formData.append('filename', [safeName, toDateInputValue(unloadDate)].filter(Boolean).join('_'));
				formData.append('token', token);
				return this.http.post<{ url?: string; error?: string }>(environment.phpUploadUrl, formData);
			}),
			mergeMap((response) =>
				response?.url
					? [{ url: response.url }]
					: throwError(() => new Error(response?.error || 'Serwer nie zwrócił adresu pliku')),
			),
		);
	}

	getFilenameFromUrl(url: string): string {
		return url.split('/').pop() || url;
	}

	/** Lets the server check that the file comes from a user of the application. */
	private async loginToken(): Promise<string> {
		const user = await firstValueFrom(this.auth.user);
		if (!user) {
			throw new Error('User is not logged in');
		}
		return user.getIdToken();
	}
}
