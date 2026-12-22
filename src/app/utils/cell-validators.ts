import { FormControl, ValidatorFn, Validators } from '@angular/forms';
import { CellValidator } from '../shared/editable-cell/editable-cell.component';
import { parseAmount } from './money';

export const requiredValidator: CellValidator = (value) => (value ? null : 'Pole wymagane');

export const amountValidator: CellValidator = (value) => {
	const amount = parseAmount(value);
	return amount !== null && amount >= 0 ? null : 'Wpisz kwotę, np. 1200,50';
};

export const integerValidator: CellValidator = (value) => (/^\d+$/.test(value) ? null : 'Wpisz liczbę dni');

export const dateValidator: CellValidator = (value) => {
	const year = Number(value.split('-')[0]);
	return year >= 2000 && year < 2100 ? null : 'Wpisz poprawną datę';
};

/** Uses the same rules as a form control, so that a cell accepts exactly what the form does. */
export function formValidator(message: string, ...rules: ValidatorFn[]): CellValidator {
	const validate = Validators.compose(rules)!;
	return (value) => (validate(new FormControl(value)) ? message : null);
}
