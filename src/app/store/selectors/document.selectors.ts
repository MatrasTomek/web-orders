import { createFeatureSelector, createSelector } from '@ngrx/store';
import { DocumentState } from '../reducers/document.reducer';

export const selectDocumentState = createFeatureSelector<DocumentState>('documents');

export const selectAllDocuments = createSelector(selectDocumentState, (state) => state.documents);

export const selectDocumentsLoadFailed = createSelector(selectDocumentState, (state) => state.loadFailed);
