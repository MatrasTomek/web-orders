import { fakeAsync, tick } from '@angular/core/testing';
import { NEVER, Observable, of } from 'rxjs';
import { OrderNumberGeneratorService } from './order-number-generator.service';
import { OrderService } from './order.service';

describe('OrderService', () => {
	const january = new Date(2027, 0, 4);
	let collection: jasmine.Spy;
	let get: jasmine.Spy;
	let counters: Record<string, { last: number }>;
	let runTransaction: (run: (transaction: any) => Promise<number>) => Promise<number>;
	let service: OrderService;

	const savedNumbers = (...numbers: string[]): Observable<object> =>
		of({ docs: numbers.map((orderNumber) => ({ data: () => ({ orderNumber }) })) });

	beforeEach(() => {
		counters = {};
		get = jasmine.createSpy('get').and.returnValue(savedNumbers('10/STY/2027', '14/STY/2027'));
		collection = jasmine.createSpy('collection').and.returnValue({ get });
		runTransaction = (run) =>
			run({
				get: async (id: string) => ({ data: () => counters[id] }),
				set: (id: string, value: { last: number }) => (counters[id] = value),
			});
		const firestore = {
			collection: () => ({ doc: (id: string) => id }),
			runTransaction: (run: (transaction: any) => Promise<number>) => runTransaction(run),
		};
		service = new OrderService({ collection, firestore } as any, new OrderNumberGeneratorService());
	});

	it('gives the number after the highest one of the year and remembers it', async () => {
		expect(await service.reserveOrderNumber(january)).toBe('15/STY/2027');
		expect(counters).toEqual({ 'orders-2027': { last: 15 } });
	});

	it('does not give a number again after its order was deleted', async () => {
		counters['orders-2027'] = { last: 20 };
		expect(await service.reserveOrderNumber(january)).toBe('21/STY/2027');
	});

	it('gives different numbers to orders saved at the same moment', async () => {
		expect(await Promise.all([service.reserveOrderNumber(january), service.reserveOrderNumber(january)])).toEqual([
			'15/STY/2027',
			'16/STY/2027',
		]);
	});

	it('works from the saved orders when the rules do not allow the counter', async () => {
		spyOn(console, 'warn');
		runTransaction = () => Promise.reject({ code: 'permission-denied' });
		expect(await service.reserveOrderNumber(january)).toBe('15/STY/2027');
	});

	it('gives no number when the counter fails for another reason', async () => {
		runTransaction = () => Promise.reject({ code: 'unavailable' });
		await expectAsync(service.reserveOrderNumber(january)).toBeRejected();
	});

	it('gives up when the server does not answer', fakeAsync(() => {
		get.and.returnValue(NEVER);
		const failed = jasmine.createSpy('failed');
		service.reserveOrderNumber(january).catch(failed);
		tick(15000);
		expect(failed).toHaveBeenCalled();
	}));

	it('asks the server for the numbers', async () => {
		await service.reserveOrderNumber(january);
		expect(get).toHaveBeenCalledOnceWith({ source: 'server' });
		const where = jasmine.createSpy('where');
		collection.calls.mostRecent().args[1]({ where });
		expect(where).toHaveBeenCalledOnceWith('orderNumber', '>', '');
	});

	it('turns the dates of old orders into milliseconds', async () => {
		const orders = [
			{ orderDetails: { loadDate: { toDate: () => january }, unloadDate: january.getTime(), loadPlace: 'Tarnów' } },
			{ orderDetails: { loadDate: null, unloadDate: 'nieznana' } },
		];
		get.and.returnValue(of({ docs: orders.map((data, index) => ({ id: String(index + 1), data: () => data })) }));
		expect(await service.getOrders()).toEqual([
			{ id: '1', orderDetails: { loadDate: january.getTime(), unloadDate: january.getTime(), loadPlace: 'Tarnów' } },
			{ id: '2', orderDetails: { loadDate: null, unloadDate: null } },
		] as any);
		expect(get).toHaveBeenCalledOnceWith({ source: 'server' });
	});

	describe('writing an order with its document record', () => {
		const order = {
			orderNumber: '10/STY/2027',
			clientDetails: { name: 'KLIENT' },
			carrierDetails: { name: 'TRANS', vat: 'PL1' },
			orderDetails: { loadDate: 1, unloadDate: null, loadPlace: 'Tarnów', unloadPlace: 'Berlin', goods: 'stal' },
			conditions: { customerFreight: '1000', carrierFreight: '800' },
		} as any;
		const record = {
			carrierDetails: { name: 'TRANS' },
			orderDetails: { loadDate: 1, unloadDate: null, loadPlace: 'Tarnów', unloadPlace: 'Berlin' },
		};
		let commits: any[][];
		let answers: (string | undefined)[];

		beforeEach(() => {
			commits = [];
			answers = [];
			const batch = () => {
				const writes: any[] = [];
				const add =
					(kind: string) =>
					(...args: any[]) =>
						writes.push([kind, ...args]);
				const commit = async () => {
					commits.push(writes);
					const code = answers.shift();
					if (code) {
						throw { code };
					}
				};
				return { set: add('set'), update: add('update'), delete: add('delete'), commit };
			};
			const firestore = { batch, collection: (name: string) => ({ doc: (id?: string) => (id ? `${name}/${id}` : { id: 'new' }) }) };
			service = new OrderService({ collection, firestore } as any, new OrderNumberGeneratorService());
		});

		it('copies no freights and no client', async () => {
			expect(await service.createOrder(order)).toEqual({ id: 'new' });
			await service.editOrder('1', order);
			expect(commits).toEqual([
				[
					['set', 'orders/new', order],
					['set', 'documents/new', record],
				],
				[
					['update', 'orders/1', order],
					['set', 'documents/1', record, { merge: true }],
				],
			]);
		});

		it('copies a changed cell only when the documents page shows it', async () => {
			const place = { 'orderDetails.loadPlace': 'Kraków' };
			const freight = { 'conditions.customerFreight': '5' };
			await service.patchOrder('1', place);
			await service.patchOrder('1', freight);
			expect(commits).toEqual([
				[
					['update', 'orders/1', place],
					['set', 'documents/1', { orderDetails: { loadPlace: 'Kraków' } }, { merge: true }],
				],
				[['update', 'orders/1', freight]],
			]);
		});

		it('attaches a file and deletes in both places', async () => {
			await service.setDocumentUrl('1', 'url');
			await service.deleteOrder('1');
			expect(commits).toEqual([
				[
					['update', 'orders/1', { documentUrl: 'url' }],
					['set', 'documents/1', { documentUrl: 'url' }, { merge: true }],
				],
				[
					['delete', 'orders/1'],
					['delete', 'documents/1'],
				],
			]);
		});

		it('saves the order alone when the rules do not allow the documents yet', async () => {
			answers = ['permission-denied'];
			await service.createOrder(order);
			expect(commits[1]).toEqual([['set', 'orders/new', order]]);
		});

		it('reports a failure', async () => {
			answers = ['permission-denied', 'permission-denied', 'unavailable'];
			await expectAsync(service.deleteOrder('1')).toBeRejected();
			await expectAsync(service.deleteOrder('1')).toBeRejected();
			expect(commits.length).toBe(3);
		});
	});
});
