import { OrderNumberGeneratorService } from './order-number-generator.service';

describe('OrderNumberGeneratorService', () => {
	const service = new OrderNumberGeneratorService();

	it('finds the highest number of the year, comparing numbers and not texts', () => {
		expect(service.highestNumber(['100/STY/2027', '14/LUT/2027', '9/STY/2027', '300/GRU/2026'], 2027)).toBe(100);
	});

	it('makes every year start from 10', () => {
		expect(service.highestNumber([], 2027)).toBe(9);
		expect(service.highestNumber(['300/GRU/2026', '3/STY/2027'], 2027)).toBe(9);
	});

	it('ignores orders without a readable number', () => {
		expect(service.highestNumber([undefined, '', 'brak', 'x/STY/2027', ' 12/STY/2027 '], 2027)).toBe(12);
	});

	it('formats a number', () => {
		expect(service.format(12, new Date(2026, 5, 3))).toBe('12/CZE/2026');
	});
});
