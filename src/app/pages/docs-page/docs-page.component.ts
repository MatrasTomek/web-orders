import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { Store } from '@ngrx/store';
import { Table } from 'primeng/table';
import { Observable, Subject, takeUntil } from 'rxjs';
import { IDocumentRecord } from 'src/app/models/document-record.model';
import { STANDALONE_CARRIER_NAME } from 'src/app/models/order.model';
import { AuthService } from 'src/app/services/auth.service';
import { ModalService } from 'src/app/services/modal.service';
import { loadDocuments } from 'src/app/store/actions/document.actions';
import { selectAllDocuments, selectDocumentsLoadFailed } from 'src/app/store/selectors/document.selectors';

@Component({
	selector: 'app-docs-page',
	templateUrl: './docs-page.component.html',
	styleUrls: ['./docs-page.component.scss'],
})
export class DocsPageComponent implements OnInit, OnDestroy {
	@ViewChild('docsTb') docsTable!: Table;

	credentials = { email: '', password: '' };
	inSubmission = false;
	showAlert = false;
	alertMsg = '';
	alertColor = 'info';

	constructor(
		public modal: ModalService,
		public auth: AuthService,
		private fireAuth: AngularFireAuth,
		private store: Store,
	) {}

	orders$: Observable<IDocumentRecord[]> = this.store.select(selectAllDocuments);
	ordersList: IDocumentRecord[] = [];
	activeOrder: IDocumentRecord | null = null;
	fieldsArray: string[] = [
		'carrierDetails.name',
		'orderDetails.loadPlace',
		'orderDetails.unloadPlace',
		'orderDetails.loadDate',
		'orderDetails.unloadDate',
	];

	readonly loadFailed$: Observable<boolean> = this.store.select(selectDocumentsLoadFailed);
	private destroy$ = new Subject<void>();

	ngOnInit() {
		this.orders$.pipe(takeUntil(this.destroy$)).subscribe((orders) => {
			this.ordersList = orders.map((order) =>
				order.isDocOnly && !order.carrierDetails?.name?.trim()
					? { ...order, carrierDetails: { ...order.carrierDetails, name: STANDALONE_CARRIER_NAME } }
					: order,
			);
			// The modal must show the new document after a replacement.
			this.activeOrder = this.ordersList.find((order) => order.id === this.activeOrder?.id) ?? this.activeOrder;
		});
		// Always, because the records change together with the orders.
		this.load();
	}

	load() {
		this.store.dispatch(loadDocuments());
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.destroy$.complete();
	}

	handleInput(event: Event) {
		const inputElement = event.target as HTMLInputElement;
		if (inputElement && inputElement.value != null) {
			this.docsTable.filterGlobal(inputElement.value, 'contains');
		}
	}

	clear(table: Table) {
		table.clear();
		this.ordersList = [...this.ordersList];
	}

	async login() {
		this.showAlert = true;
		this.alertMsg = 'Proszę czekać, logowanie trwa...';
		this.alertColor = 'info';
		this.inSubmission = true;

		try {
			await this.fireAuth.signInWithEmailAndPassword(this.credentials.email, this.credentials.password);
			this.auth.setDocsMode(true);
		} catch (e) {
			this.alertMsg = 'Błędny login lub hasło.';
			this.alertColor = 'warning';
			this.inSubmission = false;
		}
	}

	openDocsModal($event: Event, order: IDocumentRecord) {
		$event.preventDefault();
		this.activeOrder = order;
		this.modal.toggleModal('docsModal');
	}

	openStandaloneDocsModal() {
		this.activeOrder = null;
		this.modal.toggleModal('addDocOnlyModal');
	}

	resolveField(obj: any, path: string) {
		return path.split('.').reduce((o, i) => (o ? o[i] : null), obj);
	}

	sortNestedField(event: any) {
		const { data, field, order } = event;

		return data.sort((a: any, b: any) => {
			const aValue = this.getNestedValue(a, field);
			const bValue = this.getNestedValue(b, field);

			if (typeof aValue === 'string' && typeof bValue === 'string') {
				return order * aValue.localeCompare(bValue, 'pl');
			} else if (typeof aValue === 'number' && typeof bValue === 'number') {
				return order * (aValue - bValue);
			} else {
				return 0;
			}
		});
	}

	getNestedValue(obj: any, path: string): any {
		return path.split('.').reduce((acc, key) => acc && acc[key], obj);
	}

	formatRoute(order: IDocumentRecord): string {
		const loadPlace = order?.orderDetails?.loadPlace?.trim() || '';
		const unloadPlace = order?.orderDetails?.unloadPlace?.trim() || '';

		if (loadPlace && unloadPlace) {
			return `${loadPlace} - ${unloadPlace}`;
		}

		return loadPlace || unloadPlace || '-';
	}
}
