import { GetCustomerModalComponent } from './get-customer-modal.component';

describe('GetCustomerModalComponent', () => {
	function create(found: object[]) {
		const component = new GetCustomerModalComponent({ toggleModal: () => undefined } as any, { getCustomer: async () => found } as any);
		const updates: unknown[] = [];
		component.getUpdate.subscribe((update) => updates.push(update));
		return { component, updates };
	}

	it('passes on the customer that was found', async () => {
		const customer = { name: 'OMEGA' };
		const { component, updates } = create([customer]);
		component.kindOfCustomer = 'carrier';
		await component.getCustomer();
		expect(updates).toEqual([{ kindOfCustomer: 'carrier', customer }]);
	});

	it('says that there is no such customer', async () => {
		const { component, updates } = create([]);
		await component.getCustomer();
		expect(updates).toEqual([]);
		expect(component.alertMsg).toContain('Nie ma klienta');
	});
});
