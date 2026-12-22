import { IOrder } from 'src/app/models/order.model';
import { changesFor, editorValue, OrderColumn, ORDER_COLUMNS } from './order-columns';

describe('order columns', () => {
	const column = (field: string): OrderColumn => ORDER_COLUMNS.find((item) => item.field === field)!;
	const loadDate = new Date(2026, 11, 10, 8, 15).getTime();
	const order = { orderDetails: { loadDate }, conditions: { isFrachtPln: false, customerFreight: '1000' } } as IOrder;

	it('converts the edited text to the stored format', () => {
		expect(changesFor(order, column('conditions.customerFreight'), '1 200,5')).toEqual({ 'conditions.customerFreight': '1200.5' });
		expect(changesFor(order, column('conditions.isFrachtPln'), 'PLN')).toEqual({ 'conditions.isFrachtPln': true });
		expect(changesFor(order, column('orderDetails.loadDate'), '2026-12-24')).toEqual({
			'orderDetails.loadDate': new Date(2026, 11, 24, 8, 15).getTime(),
		});
	});

	it('keeps the currency of an old order when its amount is replaced', () => {
		const old = { conditions: { customerFreight: '1500 PLN' } } as IOrder;
		expect(editorValue(old, column('conditions.customerFreight'))).toBe('1500');
		expect(changesFor(old, column('conditions.customerFreight'), '1600')).toEqual({
			'conditions.customerFreight': '1600',
			'conditions.isFrachtPln': true,
		});
	});

	it('removes a typed currency when another one is chosen', () => {
		const old = { conditions: { customerFreight: '1500 PLN', carrierFreight: '1200' } } as IOrder;
		expect(changesFor(old, column('conditions.isFrachtPln'), 'EUR')).toEqual({
			'conditions.isFrachtPln': false,
			'conditions.customerFreight': '1500',
		});
	});

	it('turns a requirement on with its text and off without it', () => {
		const adr = column('conditions.adrDetails');
		expect(changesFor(order, adr, 'klasa 3')).toEqual({ 'conditions.adrDetails': 'klasa 3', 'conditions.isAdr': true });
		expect(changesFor(order, adr, '')).toEqual({ 'conditions.adrDetails': '', 'conditions.isAdr': false });
	});

	it('fills the editor also when the field is missing', () => {
		expect(editorValue(order, column('orderDetails.loadDate'))).toBe('2026-12-10');
		expect(editorValue(order, column('conditions.isFrachtPln'))).toBe('EUR');
		expect(editorValue(order, column('orderDetails.goods'))).toBe('');
	});

	it('rejects values that would break the order', () => {
		const errorFor = (field: string, value: string) => column(field).validator?.(value) ?? null;
		expect(errorFor('conditions.customerFreight', '-5')).not.toBeNull();
		expect(errorFor('conditions.customerFreight', '')).not.toBeNull();
		expect(errorFor('conditions.customerFreight', '0')).toBeNull();
		expect(errorFor('conditions.carrierTerm', '14 dni')).not.toBeNull();
		expect(errorFor('orderDetails.loadDate', '')).not.toBeNull();
		expect(errorFor('orderDetails.loadDate', '0026-12-01')).not.toBeNull();
		expect(errorFor('carrierDetails.name', '')).not.toBeNull();
		expect(errorFor('orderDetails.goods', '')).toBeNull();
	});
});
