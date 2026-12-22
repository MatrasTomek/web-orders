import { of, throwError } from 'rxjs';
import { CustomerService } from './customer.service';

describe('CustomerService', () => {
	const service = (collection: object) => new CustomerService({ collection: () => collection } as any);

	it('loads customers and reports a failure instead of waiting forever', async () => {
		const get = jasmine.createSpy('get').and.returnValue(of({ docs: [{ id: '1', data: () => ({ name: 'OMEGA' }) }] }));
		expect(await service({ get }).getCustomers()).toEqual([{ id: '1', name: 'OMEGA' }] as any);
		expect(get).toHaveBeenCalledOnceWith({ source: 'server' });
		await expectAsync(service({ get: () => throwError(() => new Error('denied')) }).getCustomers()).toBeRejected();
	});

	it('reports a failed deletion', async () => {
		const collection = { doc: () => ({ delete: () => Promise.reject(new Error('denied')) }) };
		await expectAsync(service(collection).deleteCustomer('1')).toBeRejected();
	});
});
