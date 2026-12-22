import { ICarrierDetails, IOrder, IOrderDetails } from './order.model';

/**
 * What the documents page shows, kept in the `documents` collection. For an order it has the id of the order and copies some of its
 * fields, so that documents-only users need no access to the order itself. Never add freights or client data here.
 */
export interface IDocumentRecord extends Pick<IOrder, 'id' | 'documentUrl' | 'isDocOnly'> {
	carrierDetails: Pick<ICarrierDetails, 'name'>;
	orderDetails: Pick<IOrderDetails, 'loadDate' | 'loadPlace' | 'unloadDate' | 'unloadPlace'>;
}
