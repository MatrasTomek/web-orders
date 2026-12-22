import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Action, Store, StoreModule } from '@ngrx/store';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subject } from 'rxjs';
import { SharedModule } from 'src/app/shared/shared.module';
import { TruncateTextModule } from 'src/app/shared/truncate-text/truncated-text.module';
import { loadOrdersSuccess, patchOrder, patchOrderFailure } from 'src/app/store/actions/order.actions';
import { loadSettingsSuccess } from 'src/app/store/actions/settings.actions';
import { reducers } from 'src/app/store/reducers';
import { OrdersPageComponent } from './orders-page.component';

describe('OrdersPageComponent', () => {
	let component: OrdersPageComponent;
	let fixture: ComponentFixture<OrdersPageComponent>;
	let store: Store;
	let actions$: Subject<Action>;

	const orders = Array.from({ length: 25 }, (_, index) => ({
		id: String(index),
		orderNumber: `${index + 1}/GRU/2026`,
		clientDetails: { name: 'Klient' },
		carrierDetails: { name: 'Przewoźnik' },
		orderDetails: { loadDate: new Date(2026, 11, 1).getTime() },
		conditions: { isFrachtPln: true, customerFreight: String(1000 + index), carrierFreight: '700' },
	})) as any[];

	const text = () => fixture.nativeElement.querySelector('p-table').textContent.replace(/\s/g, ' ');

	beforeEach(() => {
		actions$ = new Subject();
		TestBed.configureTestingModule({
			declarations: [OrdersPageComponent],
			imports: [
				StoreModule.forRoot(reducers),
				RouterTestingModule,
				NoopAnimationsModule,
				FormsModule,
				MultiSelectModule,
				TableModule,
				SharedModule,
				TruncateTextModule,
			],
			providers: [{ provide: Actions, useValue: actions$ }],
			schemas: [NO_ERRORS_SCHEMA],
		});
		store = TestBed.inject(Store);
		store.dispatch(loadOrdersSuccess({ orders }));
		fixture = TestBed.createComponent(OrdersPageComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('shows the margin only once the percent is known', () => {
		expect(component.margin(component.ordersList[0])).toBeNull();
		store.dispatch(loadSettingsSuccess({ marginPercent: 5 }));
		fixture.detectChanges();
		expect(component.margin(component.ordersList[0])).toBe(25000);
		expect(text()).toContain('250,00 PLN');
	});

	it('stays on the page, with the filter on, after a cell is saved', () => {
		component.ordersTable.filterGlobal('GRU', 'contains');
		component.ordersTable._filter();
		component.ordersTable.first = 10;
		fixture.detectChanges();
		const order = component.ordersList[10];

		component.saveCell(order, component.cols.find((col) => col.field === 'orderDetails.weight')!, '24t');
		fixture.detectChanges();

		expect(component.ordersTable.first).toBe(10);
		expect(text()).toContain('24t');
	});

	it('sends the changed field together with its previous value', () => {
		const dispatch = spyOn(store, 'dispatch');
		component.saveCell(component.ordersList[0], component.cols.find((col) => col.field === 'conditions.customerFreight')!, '1 500,5');
		expect(dispatch).toHaveBeenCalledOnceWith(
			patchOrder({
				orderId: '0',
				changes: { 'conditions.customerFreight': '1500.5' },
				previous: { 'conditions.customerFreight': '1000' },
			}) as any,
		);
	});

	it('tells the user about a failed save', () => {
		actions$.next(patchOrderFailure({ orderId: '0', changes: {}, previous: {}, error: 'denied' }));
		expect(component.alertMsg).toContain('Nie udało się zapisać');
	});

	it('sorts freights as numbers', () => {
		const data: any[] = ['1000', '900', '', '1200.5'].map((customerFreight) => ({ conditions: { customerFreight } }));
		component.sortNestedField({ data, field: 'conditions.customerFreight', order: 1 });
		expect(data.map((item) => item.conditions.customerFreight)).toEqual(['', '900', '1000', '1200.5']);
	});
});
