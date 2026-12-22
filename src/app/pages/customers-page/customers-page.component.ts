import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { selectAllCustomers, selectCustomersLoaded, selectCustomersLoadFailed } from 'src/app/store/selectors/customer.selectors';
import { deleteCustomer, loadCustomers, patchCustomer } from '../../store/actions/customer.actions';
import { filter, Observable, Subject, take, takeUntil } from 'rxjs';
import { ModalService } from 'src/app/services/modal.service';
import { Table } from 'primeng/table';
import ICustomer from 'src/app/models/customer.model';
import { CellValidator } from 'src/app/shared/editable-cell/editable-cell.component';
import { formValidator } from 'src/app/utils/cell-validators';
import { syncRows } from 'src/app/utils/sync-rows';

interface CustomerColumn {
	field: 'name' | 'vat' | 'adress' | 'email' | 'phone';
	header: string;
	validator: CellValidator;
}

@Component({
	selector: 'app-customers-page',
	templateUrl: './customers-page.component.html',
	styleUrls: ['./customers-page.component.scss'],
})
export class CustomersPageComponent implements OnInit, OnDestroy {
	@ViewChild('customersTb') customersTable!: Table;

	constructor(public modal: ModalService, private store: Store) {}

	customers$: Observable<ICustomer[]> = this.store.select(selectAllCustomers);
	customersList: ICustomer[] = [];
	activeCustomer: ICustomer | null = null;
	customerId: string | undefined = undefined;
	confirmationMessage: string = '';
	cardSearchTerm: string = '';

	// The same rules as in the customer form.
	readonly columns: CustomerColumn[] = [
		{ field: 'name', header: 'Nazwa', validator: formValidator('Minimum 3 znaki', Validators.required, Validators.minLength(3)) },
		{ field: 'vat', header: 'Nip', validator: formValidator('Minimum 10 znaków', Validators.required, Validators.minLength(10)) },
		{ field: 'adress', header: 'Adres', validator: formValidator('Minimum 3 znaki', Validators.required, Validators.minLength(3)) },
		{ field: 'email', header: 'eMail', validator: formValidator('Niepoprawny adres email', Validators.email) },
		{ field: 'phone', header: 'Telefon', validator: formValidator('Minimum 9 znaków', Validators.minLength(9)) },
	];

	readonly loadFailed$: Observable<boolean> = this.store.select(selectCustomersLoadFailed);
	private destroy$ = new Subject<void>();

	ngOnInit() {
		this.customers$
			.pipe(takeUntil(this.destroy$))
			.subscribe((customers) => (this.customersList = syncRows(this.customersList, customers)));
		this.store
			.select(selectCustomersLoaded)
			.pipe(
				take(1),
				filter((loaded) => !loaded),
			)
			.subscribe(() => this.load());
	}

	load() {
		this.store.dispatch(loadCustomers());
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.destroy$.complete();
	}

	saveCell(customer: ICustomer, { field }: CustomerColumn, value: string) {
		this.store.dispatch(patchCustomer({ customerId: customer.id!, changes: { [field]: value } }));
	}

	trackById(_: number, customer: ICustomer) {
		return customer.id;
	}

	// Wyszukiwarka dla widoku kart (układ 1) — filtr po stronie klienta.
	// Tabela (układ 2) nadal używa globalFilter PrimeNG bez zmian.
	get filteredCustomers(): ICustomer[] {
		const term = this.cardSearchTerm.trim().toLowerCase();
		if (!term) {
			return this.customersList;
		}
		return this.customersList.filter((customer) =>
			[customer.name, customer.vat, customer.adress, customer.email, customer.phone].some(
				(value) => value != null && value.toString().toLowerCase().includes(term),
			),
		);
	}

	openAddModal($event: Event) {
		$event.preventDefault();
		this.modal.toggleModal('addCustomer');
	}

	handleInput(event: Event) {
		const inputElement = event.target as HTMLInputElement;
		if (inputElement && inputElement.value != null) {
			this.customersTable.filterGlobal(inputElement.value, 'contains');
		}
	}

	clear(table: Table) {
		table.clear();
		this.customersList = [...this.customersList];
	}

	editCustomer($event: Event, customer: ICustomer) {
		$event.preventDefault();
		// Rows are updated in place; a copy makes the modal notice values edited in the table since it was last opened.
		this.activeCustomer = { ...customer };
		this.modal.toggleModal('editCustomer');
	}

	openConfirmationModal($event: Event, customer: ICustomer) {
		$event.preventDefault();

		this.confirmationMessage = `Czy chesz usunąć klienta: ${customer.name} ?`;
		this.customerId = customer.id;
		this.modal.toggleModal('confirmationModal');
	}

	deleteConfirmed($event: string) {
		const customerId = $event;

		this.store.dispatch(deleteCustomer({ customerId }));
	}
}
