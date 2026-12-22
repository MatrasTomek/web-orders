import { BehaviorSubject, of } from 'rxjs';
import { STANDALONE_CARRIER_NAME } from 'src/app/models/order.model';
import { selectOrdersLoaded } from 'src/app/store/selectors/order.selectors';
import { DocsPageComponent } from './docs-page.component';

describe('DocsPageComponent', () => {
	let orders$: BehaviorSubject<any[]>;
	let dispatch: jasmine.Spy;

	function open(orders: object[], loaded = true): DocsPageComponent {
		orders$ = new BehaviorSubject<any[]>(orders);
		dispatch = jasmine.createSpy('dispatch');
		const select = (selector: unknown) => (selector === selectOrdersLoaded ? of(loaded) : orders$);
		const component = new DocsPageComponent({} as any, {} as any, {} as any, { dispatch, select } as any);
		component.ngOnInit();
		return component;
	}

	it('loads the orders once, also when there are none or only one just added', () => {
		open([{ id: 'new' }], false);
		orders$.next([]);
		orders$.next([]);
		expect(dispatch).toHaveBeenCalledTimes(1);
	});

	it('names the carrier of a document without an order', () => {
		const component = open([{ id: '1', isDocOnly: true, carrierDetails: { name: ' ' } }]);
		expect(component.ordersList[0].carrierDetails.name).toBe(STANDALONE_CARRIER_NAME);
		expect(dispatch).not.toHaveBeenCalled();
	});

	it('shows the new document in the open modal', () => {
		const component = open([{ id: '1', documentUrl: 'old' }]);
		component.activeOrder = component.ordersList[0];
		orders$.next([{ id: '1', documentUrl: 'new' }]);
		expect(component.activeOrder.documentUrl).toBe('new');
	});

	it('describes the route', () => {
		const component = open([]);
		expect(component.formatRoute({ orderDetails: { loadPlace: 'Tarnów', unloadPlace: 'Berlin' } } as any)).toBe('Tarnów - Berlin');
		expect(component.formatRoute({} as any)).toBe('-');
	});
});
