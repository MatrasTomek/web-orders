import { Injectable } from '@angular/core';

@Injectable({
	providedIn: 'root',
})
export class OrderNumberGeneratorService {
	constructor() {}

	/** The number after the highest one used in the year of the given date; every year starts from 10. */
	nextNumber(usedNumbers: (string | undefined)[], date: Date): string {
		const used = usedNumbers
			.map((orderNumber) => orderNumber?.trim().match(/^(\d+)\/[^/]+\/(\d{4})$/))
			.filter((match) => Number(match?.[2]) === date.getFullYear())
			.map((match) => Number(match![1]));
		return this.numberGenerator(used.reduce((highest, number) => Math.max(highest, number), 9) + 1, date);
	}

	private numberGenerator(itemNumber: number, date: Date) {
		const month = date.getMonth();
		const year = date.getFullYear();

		return `${itemNumber}/${this.getMonthName(month)}/${year}`;
	}

	getMonthName(month: number) {
		const months = ['STY', 'LUT', 'MAR', 'KWI', 'MAJ', 'CZE', 'LIP', 'SIE', 'WRZ', 'PAZ', 'LIS', 'GRU'];
		return months[month];
	}
}
