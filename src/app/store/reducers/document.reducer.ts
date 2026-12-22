import { createReducer, on } from '@ngrx/store';
import { IDocumentRecord } from '../../models/document-record.model';
import {
	addDocumentSuccess,
	attachDocumentSuccess,
	loadDocuments,
	loadDocumentsFailure,
	loadDocumentsSuccess,
} from '../actions/document.actions';

export interface DocumentState {
	documents: IDocumentRecord[];
	loadFailed: boolean;
}

export const initialState: DocumentState = {
	documents: [],
	loadFailed: false,
};

export const documentReducer = createReducer(
	initialState,
	on(loadDocuments, (state) => ({ ...state, loadFailed: false })),
	on(loadDocumentsSuccess, (state, { documents }) => ({ ...state, documents })),
	on(loadDocumentsFailure, (state) => ({ ...state, loadFailed: true })),
	on(addDocumentSuccess, (state, { document }) => ({
		...state,
		documents: [document, ...state.documents.filter(({ id }) => id !== document.id)],
	})),
	on(attachDocumentSuccess, (state, { id, documentUrl }) => ({
		...state,
		documents: state.documents.map((document) => (document.id === id ? { ...document, documentUrl } : document)),
	})),
);
