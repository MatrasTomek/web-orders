import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AbstractControl, FormControl, ValidationErrors, Validators } from '@angular/forms';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter, take } from 'rxjs';
import { IOrder, STANDALONE_CARRIER_NAME } from '../models/order.model';
import { ModalService } from '../services/modal.service';
import { DocumentService } from '../services/document.service';
import { addOrder, addOrderFailure, addOrderSuccess } from '../store/actions/order.actions';

// Samo `required` przepuszcza ciąg spacji — trasa musi mieć realną treść.
// Zwracamy klucz `required`, żeby app-input pokazał istniejący komunikat.
function nonBlank(control: AbstractControl): ValidationErrors | null {
	return typeof control.value === 'string' && !control.value.trim() ? { required: true } : null;
}

@Component({
	selector: 'app-add-doc-only-modal',
	templateUrl: './add-doc-only-modal.component.html',
	styleUrls: ['./add-doc-only-modal.component.scss'],
})
export class AddDocOnlyModalComponent implements OnInit, OnDestroy {
	@ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

	loadDate = new FormControl<Date | null>(null);
	unloadDate = new FormControl<Date | null>(null, [Validators.required]);
	route = new FormControl('', [Validators.required, nonBlank]);

	selectedFile: File | null = null;
	isUploading = false;
	errorMessage = '';
	successMessage = '';

	get isFormValid(): boolean {
		// Data załadunku jest opcjonalna — nie wchodzi do warunku.
		return !!this.selectedFile && this.unloadDate.valid && this.route.valid;
	}

	constructor(
		public modal: ModalService,
		private store: Store,
		private documentService: DocumentService,
		private actions$: Actions,
	) {}

	ngOnInit(): void {
		this.modal.register('addDocOnlyModal');
	}

	ngOnDestroy(): void {
		this.modal.unregister('addDocOnlyModal');
	}

	onFileSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		if (input.files && input.files.length > 0) {
			this.selectedFile = input.files[0];
			this.errorMessage = '';
		}
	}

	upload(): void {
		if (!this.isFormValid) {
			this.unloadDate.markAsTouched();
			this.unloadDate.markAsDirty();
			this.route.markAsTouched();
			this.route.markAsDirty();
			return;
		}

		this.isUploading = true;
		this.errorMessage = '';
		this.successMessage = '';

		// Taken now, because closing the modal during the upload clears the form.
		const order: IOrder = {
			isDocOnly: true,
			clientDetails: { adress: '', name: '', vat: '' },
			carrierDetails: { adress: '', name: STANDALONE_CARRIER_NAME, vat: '' },
			orderDetails: {
				loadDate: this.loadDate.value?.getTime() ?? null,
				loadHrs: '',
				loadPlace: this.route.value!.trim(),
				loadAddress: '',
				unloadDate: this.unloadDate.value!.getTime(),
				unloadHrs: '',
				unloadPlace: '',
				unloadAddress: '',
			},
			conditions: { customerTerm: '', customerFreight: '', carrierTerm: '', carrierFreight: '' },
		};

		this.documentService.uploadDocument(this.selectedFile!, STANDALONE_CARRIER_NAME, this.unloadDate.value).subscribe({
			next: ({ url }) => this.save({ ...order, documentUrl: url }),
			error: () => {
				this.errorMessage = 'Błąd podczas przesyłania pliku. Spróbuj ponownie.';
				this.isUploading = false;
			},
		});
	}

	private save(order: IOrder): void {
		this.actions$
			.pipe(
				ofType(addOrderSuccess, addOrderFailure),
				filter((action) => action.order?.documentUrl === order.documentUrl),
				take(1),
			)
			.subscribe(({ type }) => {
				this.isUploading = false;
				if (type === addOrderFailure.type) {
					this.errorMessage = 'Plik został przesłany, ale nie udało się go zapisać. Spróbuj ponownie.';
				} else if (this.modal.isModalOpen('addDocOnlyModal')) {
					this.successMessage = 'Dokument został dodany pomyślnie.';
					this.resetForm();
				}
			});
		this.store.dispatch(addOrder({ Order: order }));
	}

	resetForm(): void {
		this.selectedFile = null;
		// Bez tego natywny input pliku dalej pokazuje poprzedni plik po zapisie.
		if (this.fileInput) {
			this.fileInput.nativeElement.value = '';
		}
		this.loadDate.reset(null);
		this.unloadDate.reset(null);
		this.route.reset('');
	}

	close(): void {
		this.modal.toggleModal('addDocOnlyModal');
		this.errorMessage = '';
		this.successMessage = '';
		this.resetForm();
	}
}
