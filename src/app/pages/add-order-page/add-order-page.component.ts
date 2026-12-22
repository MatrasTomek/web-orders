import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MenuItem } from 'primeng/api';
import { IOrder } from 'src/app/models/order.model';
import { ActivatedRoute, Router } from '@angular/router';

import { ModalService } from 'src/app/services/modal.service';
import { OrderService } from 'src/app/services/order.service';
import { filter, map, Observable, take } from 'rxjs';
import { ObjectUtils } from 'primeng/utils';
import { Actions, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { addOrder, addOrderFailure, addOrderSuccess, editOrder, editOrderFailure, editOrderSuccess } from 'src/app/store/actions/order.actions';
import ICustomer from 'src/app/models/customer.model';
import { toDate } from 'src/app/utils/date';
import { selectAllCustomers, selectCustomersLoaded, selectCustomersLoadFailed } from 'src/app/store/selectors/customer.selectors';
import { loadCustomers } from 'src/app/store/actions/customer.actions';

@Component({
	selector: 'app-add-order-page',
	templateUrl: './add-order-page.component.html',
	styleUrls: ['./add-order-page.component.scss'],
})
export class AddOrderPageComponent implements OnInit, OnDestroy {
	items: MenuItem[] = [];
	activeIndex: number = 0;
	orderEditData: any = {};
	readonly customersFailed$: Observable<boolean> = this.store.select(selectCustomersLoadFailed);
	customers$: Observable<ICustomer[]> = this.store.select(selectAllCustomers);
	/** Customer data kept in the edited order; listed only when it differs from the current data. */
	savedClient: ICustomer | null = null;
	savedCarrier: ICustomer | null = null;
	clientOptions$: Observable<ICustomer[]> = this.customers$;
	carrierOptions$: Observable<ICustomer[]> = this.customers$;
	selectedCustomer: ICustomer | null = null;
	selectedCarrier: ICustomer | null = null;

	constructor(
		public modal: ModalService,
		private orderItem: OrderService,
		private route: ActivatedRoute,
		private router: Router,
		private store: Store,
		private actions$: Actions,
	) {
		this.route.queryParams.subscribe((params) => {
			this.orderEditData = params;
		});
	}

	//form
	inSubmission: boolean = false;
	/** Covers the page with the spinner. */
	isWaiting = false;
	private destroyed = false;
	showAlert = false;
	alertMsg = 'Proszę czekać, klient jest dodawany.';
	alertColor = 'info';
	confirmationMessage: string = '';
	order: boolean = false;

	//clients
	client: any = null;
	carrier: any = null;
	kindOfCustomer?: 'client' | 'carrier' | null;

	//loads
	loadDate = new FormControl<Date | null>(null, [Validators.required]);
	loadHrs = new FormControl('', [Validators.required]);
	loadPlace = new FormControl('', [Validators.required]);
	loadAddress = new FormControl('', [Validators.required]);

	unloadDate = new FormControl<Date | null>(null, [Validators.required]);
	unloadHrs = new FormControl('', [Validators.required]);
	unloadPlace = new FormControl('', [Validators.required]);
	unloadAddress = new FormControl('', [Validators.required]);

	driver = new FormControl('');
	truck = new FormControl('');

	goods = new FormControl('');
	dimension = new FormControl('');
	weight = new FormControl('');

	orderForm = new FormGroup({
		loadDate: this.loadDate,
		loadHrs: this.loadHrs,
		loadPlace: this.loadPlace,
		loadAddress: this.loadAddress,
		unloadDate: this.unloadDate,
		unloadHrs: this.unloadHrs,
		unloadPlace: this.unloadPlace,
		unloadAddress: this.unloadAddress,
		driver: this.driver,
		truck: this.truck,
		goods: this.goods,
		dimension: this.dimension,
		weight: this.weight,
	});

	//conditions
	isFixed = new FormControl<boolean>(false);
	fixDetails = new FormControl('');
	isAdr = new FormControl<boolean>(false);
	adrDetails = new FormControl('');
	isFrigo = new FormControl<boolean>(false);
	isFrachtPln = new FormControl<boolean>(false);
	frigoDetails = new FormControl('');
	customerTerm = new FormControl('', [Validators.required]);
	customerFreight = new FormControl('', [Validators.required]);
	carrierTerm = new FormControl('', [Validators.required]);
	carrierFreight = new FormControl('', [Validators.required]);
	description = new FormControl('');

	conditionForm = new FormGroup({
		isFixed: this.isFixed,
		fixDetails: this.fixDetails,
		isAdr: this.isAdr,
		adrDetails: this.adrDetails,
		isFrigo: this.isFrigo,
		isFrachtPln: this.isFrachtPln,
		frigoDetails: this.frigoDetails,
		customerTerm: this.customerTerm,
		customerFreight: this.customerFreight,
		carrierTerm: this.carrierTerm,
		carrierFreight: this.carrierFreight,
		description: this.description,
	});

	onActiveIndexChange($event: number) {
		this.activeIndex = $event;
	}

	loadCustomers() {
		this.store.dispatch(loadCustomers());
	}

	ngOnDestroy() {
		this.destroyed = true;
	}

	ngOnInit() {
		this.store
			.select(selectCustomersLoaded)
			.pipe(
				take(1),
				filter((loaded) => !loaded),
			)
			.subscribe(() => this.loadCustomers());

		this.loadDate.markAsTouched();
		this.loadDate.markAsDirty();
		this.loadHrs.markAsTouched();
		this.loadHrs.markAsDirty();
		this.loadPlace.markAsTouched();
		this.loadPlace.markAsDirty();
		this.loadAddress.markAsTouched();
		this.loadAddress.markAsDirty();
		this.unloadDate.markAsTouched();
		this.unloadDate.markAsDirty();
		this.unloadHrs.markAsTouched();
		this.unloadHrs.markAsDirty();
		this.unloadPlace.markAsTouched();
		this.unloadPlace.markAsDirty();
		this.unloadAddress.markAsTouched();
		this.unloadAddress.markAsDirty();
		this.customerTerm.markAsTouched();
		this.customerTerm.markAsDirty();
		this.customerFreight.markAsTouched();
		this.customerFreight.markAsDirty();
		this.carrierTerm.markAsTouched();
		this.carrierTerm.markAsDirty();
		this.carrierFreight.markAsTouched();
		this.carrierFreight.markAsDirty();

		this.items = [
			{
				label: 'Klient | Przewoźnik',
				// command: (event: any) => this.messageService.add({severity:'info', summary:'First Step', detail: event.item.label})
			},
			{
				label: 'Dane zlecenia',
				// command: (event: any) => this.messageService.add({severity:'info', summary:'Second Step', detail: event.item.label})
			},
			{
				label: 'Warunki zlecenia',
				// command: (event: any) => this.messageService.add({severity:'info', summary:'Third Step', detail: event.item.label})
			},
		];

		if (Object.keys(this.orderEditData).length !== 0) {
			this.fillFormWithEditData();
		}
	}

	fillFormWithEditData() {
		const clientDetails =
			typeof this.orderEditData.clientDetails === 'string'
				? JSON.parse(this.orderEditData.clientDetails)
				: this.orderEditData.clientDetails;

		const carrierDetails =
			typeof this.orderEditData.carrierDetails === 'string'
				? JSON.parse(this.orderEditData.carrierDetails)
				: this.orderEditData.carrierDetails;

		const orderDetails =
			typeof this.orderEditData.orderDetails === 'string'
				? JSON.parse(this.orderEditData.orderDetails)
				: this.orderEditData.orderDetails;

		const conditions =
			typeof this.orderEditData.conditions === 'string' ? JSON.parse(this.orderEditData.conditions) : this.orderEditData.conditions;

		this.orderForm.patchValue({
			// Stored as milliseconds, while the calendar and the order number need a Date.
			loadDate: toDate(orderDetails?.loadDate),
			loadHrs: orderDetails?.loadHrs || '',
			loadPlace: orderDetails?.loadPlace || '',
			loadAddress: orderDetails?.loadAddress || '',
			unloadDate: toDate(orderDetails?.unloadDate),
			unloadHrs: orderDetails?.unloadHrs || '',
			unloadPlace: orderDetails?.unloadPlace || '',
			unloadAddress: orderDetails?.unloadAddress || '',
			driver: orderDetails?.driver || '',
			truck: orderDetails?.truck || '',
			goods: orderDetails?.goods || '',
			dimension: orderDetails?.dimension || '',
			weight: orderDetails?.weight || '',
		});

		this.conditionForm.patchValue({
			isFixed: conditions?.isFixed || false,
			fixDetails: conditions?.fixDetails || '',
			isAdr: conditions?.isAdr || false,
			adrDetails: conditions?.adrDetails || '',
			isFrigo: conditions?.isFrigo || false,
			isFrachtPln: conditions?.isFrachtPln || false,
			frigoDetails: conditions?.frigoDetails || '',
			customerTerm: conditions?.customerTerm || '',
			customerFreight: conditions?.customerFreight || '',
			carrierTerm: conditions?.carrierTerm || '',
			carrierFreight: conditions?.carrierFreight || '',
			description: conditions?.description || '',
		});

		if (!this.orderEditData.id) {
			this.selectCurrentCustomers(clientDetails?.id, carrierDetails?.id);
			return;
		}

		this.savedClient = clientDetails;
		this.savedCarrier = carrierDetails;
		this.selectedCustomer = clientDetails;
		this.selectedCarrier = carrierDetails;
		this.clientOptions$ = this.optionsWith(clientDetails);
		this.carrierOptions$ = this.optionsWith(carrierDetails);
	}

	/** A copy is a new order, so it takes today's customer data; a customer deleted since then has to be chosen again. */
	private selectCurrentCustomers(clientId?: string, carrierId?: string): void {
		this.customers$
			.pipe(
				filter((customers) => customers?.length > 0),
				take(1),
			)
			.subscribe((customers) => {
				const find = (id?: string) => customers.find((customer) => id && customer.id === id) ?? null;
				this.selectedCustomer = find(clientId);
				this.selectedCarrier = find(carrierId);
			});
	}

	/**
	 * An order keeps the customer data from the day it was made. The dropdown clears a value that is not among its options,
	 * so without this an order whose customer was changed or deleted later would open without that customer.
	 */
	private optionsWith(saved?: ICustomer | null): Observable<ICustomer[]> {
		return this.customers$.pipe(
			map((customers) =>
				!saved || customers.some((customer) => ObjectUtils.equals(customer, saved)) ? customers : [saved, ...customers],
			),
		);
	}

	getCustomer($event: any, kindOfCustomer: 'client' | 'carrier' | null) {
		$event.preventDefault();
		this.kindOfCustomer = kindOfCustomer;
		this.modal.toggleModal('getCustomer');
	}

	addCustomer($event: any, kindOfCustomer: 'client' | 'carrier' | null) {
		$event.preventDefault();
		this.kindOfCustomer = kindOfCustomer;
		this.modal.toggleModal('addCustomer');
	}

	addUpdate($event: any) {
		if (!$event.kindOfCustomer) {
			return;
		}

		if ($event.kindOfCustomer === 'client') {
			this.client = $event.customer;
		} else {
			this.carrier = $event.customer;
		}
	}

	addOrder() {
		this.activeIndex = 2;
		this.order = true;
		this.client = this.selectedCustomer;
		this.carrier = this.selectedCarrier;
	}

	resetForm($event: any, formType: string) {
		switch (formType) {
			case 'customer':
				this.selectedCustomer = null;
				this.selectedCarrier = null;
				break;
			case 'order':
				this.orderForm.reset();
				break;
			case 'conditions':
				this.conditionForm.reset();
				break;
			default:
				console.error('Nieznana wartość');
		}

		// $event.preventDefault();
		// this.confirmationMessage = `Czy chcesz wyczyścić dane ?`;
		// this.modal.toggleModal('confirmationModal');
	}

	plLocale: any = {
		firstDayOfWeek: 1,
		dayNames: ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'],
		dayNamesShort: ['ndz', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'],
		dayNamesMin: ['N', 'P', 'W', 'Ś', 'C', 'P', 'S'],
		monthNames: [
			'styczeń',
			'luty',
			'marzec',
			'kwiecień',
			'maj',
			'czerwiec',
			'lipiec',
			'sierpień',
			'wrzesień',
			'październik',
			'listopad',
			'grudzień',
		],
		monthNamesShort: ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'],
		today: 'Dziś',
		clear: 'Wyczyść',
	};

	async acceptAllForm() {
		if (this.inSubmission) {
			return;
		}
		this.showAlert = true;
		this.alertMsg = 'Proszę czekać, zlecenie jest dodawane.';
		this.alertColor = 'info';
		this.inSubmission = true;
		this.isWaiting = true;

		// Taken now: while the number is being read, Back may open another order in this very component.
		const editData = this.orderEditData;
		const orderDetails = this.orderForm.value;
		const conditions = this.conditionForm.value;
		const clientDetails = this.selectedCustomer;
		const carrierDetails = this.selectedCarrier;

		let orderNumber: string = editData?.orderNumber;
		if (!orderNumber) {
			try {
				orderNumber = await this.orderItem.reserveOrderNumber(orderDetails.loadDate!);
			} catch (e) {
				console.error(e);
				if (this.destroyed) {
					// The message below would not be seen any more.
					this.store.dispatch(addOrderFailure({ error: 'No order number' }));
				}
				this.alertMsg = 'Nie udało się nadać numeru. Zlecenie nie zostało zapisane, spróbuj jeszcze raz.';
				this.alertColor = 'warning';
				this.stopSubmission();
				return;
			}
		}

		const loadDateMilliseconds = orderDetails.loadDate ? new Date(orderDetails.loadDate).getTime() : null;
		const unloadDateMilliseconds = orderDetails.unloadDate ? new Date(orderDetails.unloadDate).getTime() : null;

		const completeOrder = {
			...(editData?.id ? { id: editData.id } : {}),
			orderNumber,
			clientDetails,
			carrierDetails,
			orderDetails: {
				...orderDetails,
				loadDate: loadDateMilliseconds,
				unloadDate: unloadDateMilliseconds,
			},
			conditions,
		};

		const isEdit = !!editData?.id;
		// Without a connection Firestore answers only after it is back, so the user must not wait for it.
		const noAnswer = setTimeout(() => {
			this.isWaiting = false;
			this.alertMsg = 'Brak odpowiedzi serwera. Nie zamykaj tej karty: zlecenie zapisze się, gdy wróci połączenie.';
			this.alertColor = 'warning';
		}, 15000);

		this.actions$
			.pipe(
				ofType(addOrderSuccess, addOrderFailure, editOrderSuccess, editOrderFailure),
				// An answer to an earlier order may still come, e.g. after the connection is back.
				filter((action) => ('orderId' in action ? action.orderId === editData?.id : !isEdit && action.order?.orderNumber === orderNumber)),
				take(1),
			)
			.subscribe(({ type }) => {
				clearTimeout(noAnswer);
				if (type === addOrderFailure.type || type === editOrderFailure.type) {
					// The reason is shown by the application; the form keeps the data, so the user can try again.
					this.showAlert = false;
					this.stopSubmission();
				} else if (!this.destroyed) {
					this.router.navigate(['/orders']);
				}
			});

		this.store.dispatch(
			isEdit ? editOrder({ orderId: editData.id, order: completeOrder as IOrder }) : addOrder({ Order: completeOrder as IOrder }),
		);
	}

	private stopSubmission() {
		this.inSubmission = false;
		this.isWaiting = false;
	}
}
