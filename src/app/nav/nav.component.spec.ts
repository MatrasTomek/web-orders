import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NavComponent } from './nav.component';

describe('NavComponent', () => {
	function links(isAuthenticated: boolean): string[] {
		TestBed.configureTestingModule({
			declarations: [NavComponent],
			imports: [RouterTestingModule],
			providers: [{ provide: AuthService, useValue: { isAuthenticated$: of(isAuthenticated) } }],
		});
		const fixture = TestBed.createComponent(NavComponent);
		fixture.detectChanges();
		return Array.from(fixture.nativeElement.querySelectorAll('li') as NodeListOf<HTMLElement>, (item) => item.textContent!.trim());
	}

	it('shows the application only to a logged-in user', () => {
		expect(links(true)).toEqual(['Dodaj zlecenie', 'Zlecenia', 'Klienci', 'Zestawienia', 'Ustawienia', 'Wyloguj', 'About']);
	});

	it('offers a visitor the documents and an account', () => {
		expect(links(false)).toEqual(['Dokumenty', 'Rejestracja', 'About']);
	});
});
