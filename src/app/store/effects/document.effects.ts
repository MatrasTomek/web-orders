import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { defer, EMPTY, of } from 'rxjs';
import { catchError, exhaustMap, map, mergeMap } from 'rxjs/operators';
import { DocumentRecordService } from '../../services/document-record.service';
import { OrderService } from '../../services/order.service';
import {
	addDocument,
	addDocumentFailure,
	addDocumentSuccess,
	attachDocument,
	attachDocumentFailure,
	attachDocumentSuccess,
	loadDocuments,
	loadDocumentsFailure,
	loadDocumentsSuccess,
} from '../actions/document.actions';
import { loadOrdersSuccess } from '../actions/order.actions';

@Injectable()
export class DocumentEffects {
	constructor(
		private actions$: Actions,
		private records: DocumentRecordService,
		private orders: OrderService,
	) {}

	loadDocuments$ = createEffect(() =>
		this.actions$.pipe(
			ofType(loadDocuments),
			mergeMap(() =>
				defer(() => this.records.getRecords()).pipe(
					map((documents) => loadDocumentsSuccess({ documents })),
					catchError((error) => of(loadDocumentsFailure({ error: error.message }))),
				),
			),
		),
	);

	addDocument$ = createEffect(() =>
		this.actions$.pipe(
			ofType(addDocument),
			mergeMap(({ document }) =>
				defer(() => this.records.addRecord(document)).pipe(
					map((id) => addDocumentSuccess({ document: { ...document, id } })),
					catchError((error) => of(addDocumentFailure({ document, error: error.message }))),
				),
			),
		),
	);

	attachDocument$ = createEffect(() =>
		this.actions$.pipe(
			ofType(attachDocument),
			mergeMap(({ id, documentUrl, isDocOnly }) =>
				defer(() => (isDocOnly ? this.records.setDocumentUrl(id, documentUrl) : this.orders.setDocumentUrl(id, documentUrl))).pipe(
					map(() => attachDocumentSuccess({ id, documentUrl })),
					catchError((error) => of(attachDocumentFailure({ id, documentUrl, error: error.message }))),
				),
			),
		),
	);

	// Orders are loaded only by users with full access, who may write the records.
	copyOrders$ = createEffect(
		() =>
			this.actions$.pipe(
				ofType(loadOrdersSuccess),
				exhaustMap(({ orders }) =>
					defer(() => this.records.copyOrders(orders)).pipe(
						catchError((error) => {
							console.warn('The orders have not been copied to the documents. It will be tried again.', error);
							return EMPTY;
						}),
					),
				),
			),
		{ dispatch: false },
	);
}
