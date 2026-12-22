import { Component, EventEmitter, Output } from '@angular/core';

@Component({
	selector: 'app-load-error',
	template: `
		<p class="form-warning" role="alert">Nie udało się wczytać danych. Sprawdź połączenie z internetem.</p>
		<p-button type="button" label="Wczytaj ponownie" (click)="retry.emit()"></p-button>
	`,
})
export class LoadErrorComponent {
	@Output() retry = new EventEmitter<void>();
}
