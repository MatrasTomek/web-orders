import { createAction, props } from '@ngrx/store';
import { IDocumentRecord } from '../../models/document-record.model';

export const loadDocuments = createAction('[Document] Load Documents');
export const loadDocumentsSuccess = createAction('[Document] Load Documents Success', props<{ documents: IDocumentRecord[] }>());
export const loadDocumentsFailure = createAction('[Document] Load Documents Failure', props<{ error: string }>());

/** A document without an order. */
export const addDocument = createAction('[Document] Add Document', props<{ document: IDocumentRecord }>());
export const addDocumentSuccess = createAction('[Document] Add Document Success', props<{ document: IDocumentRecord }>());
export const addDocumentFailure = createAction('[Document] Add Document Failure', props<{ document: IDocumentRecord; error: string }>());

/** Attaches a file, or replaces it. The id is the same for an order and its document record. */
export const attachDocument = createAction('[Document] Attach Document', props<{ id: string; documentUrl: string; isDocOnly: boolean }>());
export const attachDocumentSuccess = createAction('[Document] Attach Document Success', props<{ id: string; documentUrl: string }>());
export const attachDocumentFailure = createAction(
	'[Document] Attach Document Failure',
	props<{ id: string; documentUrl: string; error: string }>(),
);
