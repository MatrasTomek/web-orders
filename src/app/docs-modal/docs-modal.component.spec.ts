import { SimpleChange } from '@angular/core';
import { Action } from '@ngrx/store';
import { Subject } from 'rxjs';
import { attachDocument, attachDocumentFailure, attachDocumentSuccess } from '../store/actions/document.actions';
import { DocsModalComponent } from './docs-modal.component';

describe('DocsModalComponent', () => {
	const saved = { id: '1', documentUrl: 'url' };
	let component: DocsModalComponent;
	let uploaded$: Subject<{ url: string }>;
	let actions$: Subject<Action>;
	let dispatch: jasmine.Spy;
	let isOpen: boolean;

	beforeEach(() => {
		isOpen = true;
		uploaded$ = new Subject();
		actions$ = new Subject();
		dispatch = jasmine.createSpy('dispatch');
		component = new DocsModalComponent(
			{ isModalOpen: () => isOpen } as any,
			{ dispatch } as any,
			{ uploadDocument: () => uploaded$ } as any,
			actions$ as any,
		);
		component.activeOrder = { id: '1', orderNumber: '1/GRU/2026' } as any;
		component.selectedFile = new File([], 'a.pdf');
		component.upload();
	});

	it('reports success only after the order is saved', () => {
		uploaded$.next({ url: 'url' });
		expect(dispatch).toHaveBeenCalledOnceWith(attachDocument({ ...saved, isDocOnly: false }));
		expect(component.successMessage).toBe('');
		actions$.next(attachDocumentSuccess(saved));
		expect(component.successMessage).not.toBe('');
		expect(component.isUploading).toBeFalse();
	});

	it('reports an error when the order could not be saved', () => {
		uploaded$.next({ url: 'url' });
		actions$.next(attachDocumentFailure({ ...saved, error: 'denied' }));
		expect(component.successMessage).toBe('');
		expect(component.errorMessage).toContain('nie udało się zapisać');
	});

	it('saves the document in the order it was sent for, even when another one is open by then', () => {
		component.activeOrder = { id: '2' } as any;
		uploaded$.next({ url: 'url' });
		expect(dispatch).toHaveBeenCalledOnceWith(attachDocument({ ...saved, isDocOnly: false }));
		actions$.next(attachDocumentSuccess(saved));
		expect(component.successMessage).toBe('');
		expect(component.isUploading).toBeFalse();
	});

	it('does not hide a failure in a closed modal, also for a document without an order number', () => {
		isOpen = false;
		component.activeOrder!.orderNumber = undefined;
		component.activeOrder!.carrierDetails = { name: 'OMEGA' } as any;
		uploaded$.error(new Error('offline'));
		expect(component.backgroundError).toContain('Zlecenie OMEGA: Błąd');
	});

	it('recovers when the upload cannot even start', () => {
		component.isUploading = false;
		component.documentService.uploadDocument = () => {
			throw new RangeError('Invalid time value');
		};
		component.upload();
		expect(component.isUploading).toBeFalse();
		expect(component.errorMessage).not.toBe('');
	});

	it('names the order whose upload failed after another one was opened', () => {
		component.activeOrder = { id: '2' } as any;
		uploaded$.error(new Error('offline'));
		expect(component.errorMessage).toBe('');
		expect(component.backgroundError).toContain('Zlecenie 1/GRU/2026');
	});

	it('forgets the result when another order is opened, but not when the same one is updated', () => {
		const change = (id: string) => component.ngOnChanges({ activeOrder: new SimpleChange({ id: '1' }, { id }, false) });
		component.successMessage = 'ok';
		change('1');
		expect(component.successMessage).toBe('ok');
		change('2');
		expect(component.successMessage).toBe('');
	});
});
