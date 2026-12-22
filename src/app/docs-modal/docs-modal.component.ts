import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { defer, EMPTY, filter, map, merge, Observable, switchMap, take } from 'rxjs';
import { IDocumentRecord } from '../models/document-record.model';
import { IOrder, STANDALONE_CARRIER_NAME } from '../models/order.model';
import { ModalService } from '../services/modal.service';
import { DocumentService } from '../services/document.service';
import { attachDocument, attachDocumentFailure, attachDocumentSuccess } from '../store/actions/document.actions';

/** An order, or its record on the documents page, which has no number. */
type ShownOrder = IDocumentRecord & Pick<IOrder, 'orderNumber'>;

@Component({
	selector: 'app-docs-modal',
	templateUrl: './docs-modal.component.html',
	styleUrls: ['./docs-modal.component.scss'],
})
export class DocsModalComponent implements OnInit, OnChanges, OnDestroy {
	@Input() activeOrder: ShownOrder | null = null;

	readonly standaloneCarrierName = STANDALONE_CARRIER_NAME;

	selectedFile: File | null = null;
	isUploading = false;
	errorMessage = '';
	successMessage = '';
	showUploadView = false;
	/** Failure of an upload whose order is no longer on screen: the modal was closed or shows another order. */
	backgroundError = '';

	constructor(
		public modal: ModalService,
		private store: Store,
		public documentService: DocumentService,
		private actions$: Actions,
	) {}

	ngOnInit(): void {
		this.modal.register('docsModal');
	}

	ngOnChanges({ activeOrder }: SimpleChanges): void {
		// The result of an upload concerns only the order it was made for.
		if (activeOrder && activeOrder.previousValue?.id !== activeOrder.currentValue?.id) {
			this.errorMessage = '';
			this.successMessage = '';
			this.selectedFile = null;
			this.showUploadView = false;
		}
	}

	ngOnDestroy(): void {
		this.modal.unregister('docsModal');
	}

	get hasDocument(): boolean {
		return !!this.activeOrder?.documentUrl && !this.showUploadView;
	}

	onFileSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		if (input.files && input.files.length > 0) {
			this.selectedFile = input.files[0];
			this.errorMessage = '';
			// Otherwise the browser reports no change when the same file is chosen again.
			input.value = '';
		}
	}

	upload(): void {
		// Dokument bez zlecenia dodaje osobny modal (addDocOnlyModal) — tu zawsze
		// mamy zlecenie, do którego plik jest podpinany.
		const order = this.activeOrder;
		if (!this.selectedFile || !order) return;

		const carrierName = order.carrierDetails?.name || this.standaloneCarrierName;

		this.isUploading = true;
		this.errorMessage = '';
		this.successMessage = '';
		this.backgroundError = '';

		const file = this.selectedFile;
		// `defer` turns an exception, e.g. for a missing unloading date, into an error handled below.
		defer(() => this.documentService.uploadDocument(file, carrierName, order.orderDetails?.unloadDate))
			.pipe(switchMap(({ url }) => this.saveUrl(order, url)))
			.subscribe({
				next: (saved) =>
					this.finishUpload(
						order,
						saved ? '' : 'Plik został przesłany, ale nie udało się zapisać go w zleceniu. Spróbuj ponownie.',
					),
				error: () => this.finishUpload(order, 'Błąd podczas przesyłania pliku. Spróbuj ponownie.'),
			});
	}

	/** Emits once whether the address has been saved. */
	private saveUrl({ id, isDocOnly }: ShownOrder, documentUrl: string): Observable<boolean> {
		const answer$ = this.actions$.pipe(
			ofType(attachDocumentSuccess, attachDocumentFailure),
			filter((action) => action.id === id && action.documentUrl === documentUrl),
			map(({ type }) => type === attachDocumentSuccess.type),
		);
		const save$ = defer(() => {
			this.store.dispatch(attachDocument({ id: id!, documentUrl, isDocOnly: !!isDocOnly }));
			return EMPTY;
		});
		return merge(answer$, save$).pipe(take(1));
	}

	private finishUpload(order: ShownOrder, error: string): void {
		this.isUploading = false;
		const isActive = this.activeOrder?.id === order.id;
		if (isActive && !error) {
			this.successMessage = 'Dokument został przesłany pomyślnie.';
			this.selectedFile = null;
			this.showUploadView = false;
		} else if (isActive && this.modal.isModalOpen('docsModal')) {
			this.errorMessage = error;
		} else if (error) {
			this.backgroundError = `${this.describe(order)}: ${error}`;
		}
	}

	/** Documents without an order have no number, and the documents table does not show it either. */
	private describe({ orderNumber, carrierDetails, orderDetails }: ShownOrder): string {
		const route = [orderDetails?.loadPlace, orderDetails?.unloadPlace].filter(Boolean).join(' – ');
		return ['Zlecenie', orderNumber, carrierDetails?.name, route].filter(Boolean).join(', ').replace(', ', ' ');
	}

	openInNewTab(): void {
		// Any other kind of address, such as `javascript:`, would run in this application.
		if (this.activeOrder?.documentUrl && /^https?:\/\//i.test(this.activeOrder.documentUrl)) {
			window.open(this.activeOrder.documentUrl, '_blank');
		}
	}

	switchToUpload(): void {
		this.showUploadView = true;
		this.errorMessage = '';
		this.successMessage = '';
		this.selectedFile = null;
	}

	cancelUpload(): void {
		this.showUploadView = false;
		this.errorMessage = '';
		this.selectedFile = null;
	}

	close(): void {
		this.modal.toggleModal('docsModal');
		this.showUploadView = false;
		this.errorMessage = '';
		this.successMessage = '';
		this.selectedFile = null;
	}
}
