import { Injectable } from '@angular/core';

const MONTHS = ['STY', 'LUT', 'MAR', 'KWI', 'MAJ', 'CZE', 'LIP', 'SIE', 'WRZ', 'PAZ', 'LIS', 'GRU'];
/** Every year starts from 10. */
const BEFORE_FIRST = 9;

/** Order numbers such as `12/CZE/2026`: the number within the year, the month and the year of loading. */
@Injectable({
	providedIn: 'root',
})
export class OrderNumberGeneratorService {
	highestNumber(orderNumbers: (string | undefined)[], year: number): number {
		return orderNumbers
			.map((orderNumber) => orderNumber?.trim().match(/^(\d+)\/[^/]+\/(\d{4})$/))
			.filter((match) => Number(match?.[2]) === year)
			.reduce((highest, match) => Math.max(highest, Number(match![1])), BEFORE_FIRST);
	}

	format(itemNumber: number, date: Date): string {
		return `${itemNumber}/${MONTHS[date.getMonth()]}/${date.getFullYear()}`;
	}
}
