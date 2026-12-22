import { DocumentRecordService } from './document-record.service';

describe('DocumentRecordService', () => {
	let data: Record<string, any>;
	let transactions: number;
	let failOn: number;
	let service: DocumentRecordService;

	const snapshot = (path: string) => ({ exists: path in data, data: () => data[path], ref: path });

	beforeEach(() => {
		data = {};
		transactions = 0;
		failOn = 0;
		const marker = {
			get: async () => snapshot('migrations/documents'),
			set: async (value: object) => (data['migrations/documents'] = value),
		};
		const firestore = {
			collection: (name: string) => ({ doc: (id: string) => (name === 'migrations' ? marker : `${name}/${id}`) }),
			runTransaction: async (run: (transaction: object) => Promise<void>) => {
				if (++transactions === failOn) {
					throw new Error('offline');
				}
				await run({
					get: async (path: string) => snapshot(path),
					set: (path: string, value: object) => (data[path] = { ...data[path], ...value }),
				});
			},
		};
		service = new DocumentRecordService({ firestore } as any);
	});

	const ids = (count: number) => Array.from({ length: count }, (_, index) => ({ id: String(index) })) as any[];

	it('copies the older orders as they are now, without freights', async () => {
		data['orders/0'] = {
			conditions: { customerFreight: '1' },
			documentUrl: 'new',
			orderDetails: { loadDate: new Date(5).toISOString() },
		};
		await service.copyOrders([{ id: '0', documentUrl: 'old' }, { id: 'deleted' }] as any[]);
		expect(data['documents/0']).toEqual({ documentUrl: 'new', orderDetails: { loadDate: 5, unloadDate: null } });
		expect('documents/deleted' in data).toBeFalse();
	});

	it('copies them only once', async () => {
		data['migrations/documents'] = {};
		await service.copyOrders(ids(1));
		expect(transactions).toBe(0);
	});

	it('starts again after an interruption, and keeps a file replaced meanwhile', async () => {
		ids(101).forEach(({ id }) => (data[`orders/${id}`] = { isDocOnly: true, documentUrl: 'old' }));
		failOn = 2;
		await expectAsync(service.copyOrders(ids(101))).toBeRejected();
		expect('migrations/documents' in data).toBeFalse();
		data['documents/0'].documentUrl = 'new';

		await service.copyOrders(ids(101));
		expect(data['documents/0'].documentUrl).toBe('new');
		expect(data['documents/100'].documentUrl).toBe('old');
		expect('migrations/documents' in data).toBeTrue();
	});
});
