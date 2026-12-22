import { Subject } from 'rxjs';
import { addOrderFailure, addOrderSuccess } from '../store/actions/order.actions';
import { AddDocOnlyModalComponent } from './add-doc-only-modal.component';

describe('AddDocOnlyModalComponent', () => {
	const unloadDate = new Date(2026, 11, 10);
	const url = 'https://example.com/uploads/a.pdf';
	let uploaded$: Subject<{ url: string }>;
	let actions$: Subject<any>;
	let dispatch: jasmine.Spy;
	let component: AddDocOnlyModalComponent;

	beforeEach(() => {
		uploaded$ = new Subject();
		actions$ = new Subject();
		dispatch = jasmine.createSpy('dispatch');
		const modal = { isModalOpen: () => true, toggleModal: () => undefined };
		component = new AddDocOnlyModalComponent(modal as any, { dispatch } as any, { uploadDocument: () => uploaded$ } as any, actions$ as any);
		component.selectedFile = new File([], 'a.pdf');
		component.route.setValue(' Tarnów - Berlin ');
		component.unloadDate.setValue(unloadDate);
		component.upload();
	});

	it('saves the data from the moment of sending, also when the modal was closed during the upload', () => {
		component.close();
		uploaded$.next({ url });
		const { Order } = dispatch.calls.mostRecent().args[0];
		expect(Order.documentUrl).toBe(url);
		expect(Order.orderDetails.loadPlace).toBe('Tarnów - Berlin');
		expect(Order.orderDetails.unloadDate).toBe(unloadDate.getTime());
	});

	it('reports success only after the document has been saved', () => {
		uploaded$.next({ url });
		expect(component.successMessage).toBe('');
		actions$.next(addOrderSuccess({ order: { documentUrl: url } as any }));
		expect(component.successMessage).not.toBe('');
		expect(component.isUploading).toBeFalse();
	});

	it('keeps the form when the document could not be saved', () => {
		uploaded$.next({ url });
		actions$.next(addOrderFailure({ error: 'denied', order: { documentUrl: url } as any }));
		expect(component.errorMessage).toContain('nie udało się');
		expect(component.route.value).toBe(' Tarnów - Berlin ');
	});
});
