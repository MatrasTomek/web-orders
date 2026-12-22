import { OrderNumberGeneratorService } from './order-number-generator.service';

describe('OrderNumberGeneratorService', () => {
	const service = new OrderNumberGeneratorService();
	const january = new Date(2027, 0, 4);

	it('takes the number after the highest one of the year, also when orders in between were deleted', () => {
		expect(service.nextNumber(['10/STY/2027', '14/LUT/2027', '9/STY/2027', '300/GRU/2026'], january)).toBe('15/STY/2027');
	});

	it('starts every year from 10', () => {
		expect(service.nextNumber([], january)).toBe('10/STY/2027');
		expect(service.nextNumber(['300/GRU/2026', '3/STY/2027'], january)).toBe('10/STY/2027');
	});

	it('ignores orders without a readable number', () => {
		expect(service.nextNumber([undefined, '', 'brak', 'x/STY/2027', ' 12/STY/2027 '], january)).toBe('13/STY/2027');
	});
});
