import { Component, Input, OnDestroy, OnInit, Output, EventEmitter } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { addCustomer, addCustomerFailure, addCustomerSuccess } from '../store/actions/customer.actions';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { ModalService } from 'src/app/services/modal.service';
import ICustomer from '../models/customer.model';
import { filter, first, Observable, Subject, take, takeUntil } from 'rxjs';
import { selectAllCustomers } from '../store/selectors/customer.selectors';

@Component({
	selector: 'app-add-customer-modal',
	templateUrl: './add-customer-modal.component.html',
	styleUrls: ['./add-customer-modal.component.scss'],
})
export class AddCustomerModalComponent implements OnInit, OnDestroy {
	@Input() activeCustomer: ICustomer | null = null;
	@Input() kindOfCustomer?: 'client' | 'carrier' | null = null;
	@Output() addUpdate = new EventEmitter();

	constructor(public modal: ModalService, private store: Store, private actions$: Actions) {}

	customers$: Observable<ICustomer[]> = this.store.select(selectAllCustomers);

	inSubmission: boolean = false;
	private destroy$ = new Subject<void>();

	showAlert: boolean = false;
	alertMsg: string = 'Proszę czekać, klient jest zapisywany.';
	alertColor: string = 'info';

	name = new FormControl('', [Validators.required, Validators.minLength(3)]);
	address = new FormControl('', [Validators.required, Validators.minLength(3)]);
	vat = new FormControl('', [Validators.required, Validators.minLength(10)]);
	email = new FormControl('', [Validators.email]);
	phone = new FormControl('', [Validators.minLength(9)]);

	customerForm = new FormGroup({
		name: this.name,
		adress: this.address,
		vat: this.vat,
		email: this.email,
		phone: this.phone,
	});

	ngOnInit(): void {
		this.modal.register('addCustomer');
	}

	ngOnChanges() {
		if (!this.activeCustomer) {
			return;
		}
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.modal.unregister('addCustomer');
	}

	addCustomer() {
		this.showAlert = true;
		this.alertMsg = 'Proszę czekać, klient jest dodawany.';
		this.alertColor = 'info';
		this.inSubmission = true;

		const vat = this.customerForm.get('vat')?.value?.trim();

		this.customers$.pipe(first()).subscribe((customers) => {
			const customer = this.customerForm.value as ICustomer;
			const vatExists = customers.some((customer) => customer.vat.trim() === vat);

			if (vatExists) {
				this.alertMsg = 'Klient z podanym numerem VAT już istnieje.';
				this.alertColor = 'warning';
				this.inSubmission = false;
				setTimeout(() => {
					this.showAlert = false;
				}, 3000);
				return;
			}

			const answer$ = this.actions$.pipe(
				ofType(addCustomerSuccess, addCustomerFailure),
				filter((action) => action.customer.vat === customer.vat),
				take(1),
				takeUntil(this.destroy$),
			);
			answer$.subscribe(({ type }) => {
				this.inSubmission = false;
				if (type === addCustomerFailure.type) {
					// The reason is shown by the application; the form keeps the data.
					this.showAlert = false;
					return;
				}
				this.addUpdate.emit();
				this.alertMsg = 'Sukces! Klient dodany.';
				this.alertColor = 'success';
				if (this.modal.isModalOpen('addCustomer')) {
					this.closeModal('close');
				}
				setTimeout(() => {
					this.showAlert = false;
				}, 2500);
			});
			this.store.dispatch(addCustomer({ customer }));
		});
	}

	closeModal($event: any) {
		this.modal.toggleModal('addCustomer');
	}
}
