import { firstValueFrom, NEVER, of } from 'rxjs';
import { fakeAsync, tick } from '@angular/core/testing';
import { OrderService } from './order.service';

describe('OrderService', () => {
	it('reads the order numbers from the server, not from data loaded earlier', async () => {
		const docs = [{ orderNumber: '10/STY/2027' }, {}].map((data) => ({ data: () => data }));
		const get = jasmine.createSpy('get').and.returnValue(of({ docs }));
		const collection = jasmine.createSpy('collection').and.returnValue({ get });
		const service = new OrderService({ collection } as any);

		expect(await firstValueFrom(service.getOrderNumbers())).toEqual(['10/STY/2027', undefined]);
		expect(get).toHaveBeenCalledOnceWith({ source: 'server' });

		const where = jasmine.createSpy('where');
		collection.calls.mostRecent().args[1]({ where });
		expect(where).toHaveBeenCalledOnceWith('orderNumber', '>', '');
	});

	it('gives up when the server does not answer', fakeAsync(() => {
		const service = new OrderService({ collection: () => ({ get: () => NEVER }) } as any);
		const error = jasmine.createSpy('error');
		service.getOrderNumbers().subscribe({ error });
		tick(15000);
		expect(error).toHaveBeenCalled();
	}));
});
