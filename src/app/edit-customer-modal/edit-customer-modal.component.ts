import { Component, Input, OnDestroy, OnInit, Output, EventEmitter } from '@angular/core';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { filter, Subject, take, takeUntil } from 'rxjs';
import { editCustomer, editCustomerFailure, editCustomerSuccess } from '../store/actions/customer.actions';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { ModalService } from 'src/app/services/modal.service';
import ICustomer from '../models/customer.model';

@Component({
	selector: 'app-edit-customer-modal',
	templateUrl: './edit-customer-modal.component.html',
	styleUrls: ['./edit-customer-modal.component.scss'],
})
export class EditCustomerModalComponent implements OnInit, OnDestroy {
	@Input() activeCustomer: ICustomer | null = null;
	@Output() editUpdate = new EventEmitter();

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
	customerID = new FormControl('');

	editCustomerForm = new FormGroup({
		name: this.name,
		adress: this.address,
		vat: this.vat,
		email: this.email,
		phone: this.phone,
		id: this.customerID,
	});

	constructor(public modal: ModalService, private store: Store, private actions$: Actions) {}

	ngOnInit(): void {
		this.modal.register('editCustomer');
	}

	ngOnChanges() {
		if (!this.activeCustomer) {
			return;
		}
		this.inSubmission = false;
		this.showAlert = false;
		this.name.setValue(this.activeCustomer.name);
		this.address.setValue(this.activeCustomer.adress);
		this.vat.setValue(this.activeCustomer.vat);
		// Firestore rejects a whole write that contains `undefined`.
		this.email.setValue(this.activeCustomer.email ?? '');
		this.phone.setValue(this.activeCustomer.phone ?? '');
		this.customerID.setValue(this.activeCustomer.id as string);
	}

	ngOnDestroy() {
		this.destroy$.next();
		this.modal.unregister('editCustomer');
	}

	editCustomer() {
		if (!this.activeCustomer) {
			return;
		}
		this.showAlert = true;
		this.alertMsg = 'Proszę czekać, klient jest zapisywany.';
		this.alertColor = 'info';
		this.inSubmission = true;
		const customer = this.editCustomerForm.value as ICustomer;
		const answer$ = this.actions$.pipe(
			ofType(editCustomerSuccess, editCustomerFailure),
			filter((action) => action.customer.id === customer.id),
			take(1),
			takeUntil(this.destroy$),
		);
		answer$.subscribe(({ type }) => {
			if (this.activeCustomer?.id !== customer.id) {
				return;
			}
			this.inSubmission = false;
			if (type === editCustomerFailure.type) {
				// The reason is shown by the application; the form keeps the data.
				this.showAlert = false;
				return;
			}
			this.editUpdate.emit();
			this.alertMsg = 'Sukces! Klient zapisany.';
			this.alertColor = 'success';
			if (this.modal.isModalOpen('editCustomer')) {
				this.closeModal('close');
			}
			setTimeout(() => {
				this.showAlert = false;
			}, 2500);
		});
		this.store.dispatch(editCustomer({ customer }));
	}

	closeModal($event: any) {
		this.modal.toggleModal('editCustomer');
	}
}
