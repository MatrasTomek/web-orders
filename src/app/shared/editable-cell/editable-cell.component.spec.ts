import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditableCellComponent } from './editable-cell.component';

describe('EditableCellComponent', () => {
	let fixture: ComponentFixture<EditableCellComponent>;
	let component: EditableCellComponent;
	let saved: string[];

	const query = <T extends HTMLElement>(selector: string) => fixture.nativeElement.querySelector(selector) as T;
	const editor = () => query<HTMLInputElement>('.cell-editor');
	const press = (element: HTMLElement, key: string, init: KeyboardEventInit = {}) =>
		element.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init }));

	beforeEach(() => {
		TestBed.configureTestingModule({ declarations: [EditableCellComponent] });
		fixture = TestBed.createComponent(EditableCellComponent);
		component = fixture.componentInstance;
		component.value = 'Berlin';
		saved = [];
		component.save.subscribe((value) => saved.push(value));
		document.body.appendChild(fixture.nativeElement);
		fixture.detectChanges();
	});

	afterEach(() => fixture.nativeElement.remove());

	function edit(value: string) {
		query('.cell-view').click();
		editor().value = value;
	}

	it('opens on click and on Enter with the current value focused', () => {
		query('.cell-view').click();
		expect(editor().value).toBe('Berlin');
		expect(document.activeElement).toBe(editor());
		press(editor(), 'Escape');
		press(query('.cell-view'), 'Enter');
		expect(editor()).toBeTruthy();
	});

	it('saves once on Enter, trimmed, and returns focus to the cell', () => {
		edit('  Praga ');
		press(editor(), 'Enter');
		expect(saved).toEqual(['Praga']);
		expect(document.activeElement).toBe(query('.cell-view'));
	});

	it('saves when focus leaves the editor', () => {
		edit('Praga');
		editor().blur();
		expect(saved).toEqual(['Praga']);
		expect(editor()).toBeNull();
	});

	it('keeps the text when the user switches to another window', () => {
		edit('Pra');
		editor().dispatchEvent(new Event('blur'));
		expect(saved).toEqual([]);
		expect(editor().value).toBe('Pra');
	});

	it('lets the user leave an incorrect value that they have not touched', () => {
		component.validator = () => 'Błąd';
		query('.cell-view').click();
		editor().blur();
		expect(editor()).toBeNull();
		expect(saved).toEqual([]);
	});

	it('keeps line breaks of multiline text', () => {
		fixture.componentRef.setInput('type', 'multiline');
		fixture.componentRef.setInput('value', 'a\r\nb');
		fixture.detectChanges();
		query('.cell-view').click();
		press(editor(), 'Enter', { shiftKey: true });
		expect(editor()).toBeTruthy();
		press(editor(), 'Enter');
		expect(saved).toEqual([]);
		edit('a\nc');
		press(editor(), 'Enter');
		expect(saved).toEqual(['a\nc']);
	});

	it('discards the text on Escape', () => {
		edit('Praga');
		press(editor(), 'Escape');
		expect(saved).toEqual([]);
		expect(editor()).toBeNull();
	});

	it('does not save an unchanged value or an Enter that ends text composition', () => {
		edit('Berlin');
		press(editor(), 'Enter');
		edit('Praga');
		press(editor(), 'Enter', { isComposing: true });
		expect(saved).toEqual([]);
		expect(editor()).toBeTruthy();
	});

	it('stays open with a message until the value is correct', () => {
		component.validator = (value) => (value ? null : 'Pole wymagane');
		edit('');
		press(editor(), 'Enter');
		fixture.detectChanges();
		expect(saved).toEqual([]);
		expect(query('.cell-error').textContent).toBe('Pole wymagane');

		editor().value = 'Praga';
		press(editor(), 'Enter');
		expect(saved).toEqual(['Praga']);
	});

	it('edits dates and options', () => {
		fixture.componentRef.setInput('type', 'date');
		fixture.componentRef.setInput('value', '2026-12-22');
		query('.cell-view').click();
		expect(editor().value).toBe('2026-12-22');
		press(editor(), 'Escape');

		fixture.componentRef.setInput('type', 'select');
		fixture.componentRef.setInput('value', 'EUR');
		fixture.componentRef.setInput('options', ['PLN', 'EUR'].map((value) => ({ value, label: value })));
		fixture.detectChanges();
		edit('PLN');
		press(editor(), 'Enter');
		expect(saved).toEqual(['PLN']);
	});
});
