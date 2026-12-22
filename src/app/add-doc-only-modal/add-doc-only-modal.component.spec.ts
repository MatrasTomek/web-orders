import { Subject } from 'rxjs';
import { addDocumentFailure, addDocumentSuccess } from '../store/actions/document.actions';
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
		component = new AddDocOnlyModalComponent(
			modal as any,
			{ dispatch } as any,
			{ uploadDocument: () => uploaded$ } as any,
			actions$ as any,
		);
		component.selectedFile = new File([], 'a.pdf');
		component.route.setValue(' Tarnów - Berlin ');
		component.unloadDate.setValue(unloadDate);
		component.upload();
	});

	it('saves the data from the moment of sending, also when the modal was closed during the upload', () => {
		component.close();
		uploaded$.next({ url });
		const { document } = dispatch.calls.mostRecent().args[0];
		expect(document.documentUrl).toBe(url);
		expect(document.orderDetails.loadPlace).toBe('Tarnów - Berlin');
		expect(document.orderDetails.unloadDate).toBe(unloadDate.getTime());
	});

	it('reports success only after the document has been saved', () => {
		uploaded$.next({ url });
		expect(component.successMessage).toBe('');
		actions$.next(addDocumentSuccess({ document: { documentUrl: url } as any }));
		expect(component.successMessage).not.toBe('');
		expect(component.isUploading).toBeFalse();
	});

	it('shows why the server refused the file', () => {
		uploaded$.error({ status: 403, error: { error: 'Brak dostępu. Zaloguj się ponownie' } });
		expect(component.errorMessage).toBe('Brak dostępu. Zaloguj się ponownie.');
		expect(component.isUploading).toBeFalse();
	});

	it('keeps the form when the document could not be saved', () => {
		uploaded$.next({ url });
		actions$.next(addDocumentFailure({ error: 'denied', document: { documentUrl: url } as any }));
		expect(component.errorMessage).toContain('nie udało się');
		expect(component.route.value).toBe(' Tarnów - Berlin ');
	});
});
