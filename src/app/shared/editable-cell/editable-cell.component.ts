import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';

export type CellType = 'text' | 'multiline' | 'amount' | 'integer' | 'date' | 'select';

export interface CellOption {
	value: string;
	label: string;
}

/** Returns an error message, or null when the value is correct. */
export type CellValidator = (value: string) => string | null;

let nextId = 0;

/**
 * Table cell edited in place. The projected content is the read view.
 * Click, Enter, Space or F2 opens the editor; Enter, Tab or leaving the field saves; Esc cancels.
 * In multiline text Shift+Enter starts a new line.
 */
@Component({
	selector: 'app-editable-cell',
	templateUrl: './editable-cell.component.html',
	styleUrls: ['./editable-cell.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditableCellComponent {
	/** Value put into the editor. */
	@Input() value = '';
	@Input() type: CellType = 'text';
	/** Name of the field for screen readers. */
	@Input() label = '';
	@Input() options: CellOption[] = [];
	@Input() validator?: CellValidator;
	/** Emits the trimmed value, only when it is correct and different from the current one. */
	@Output() save = new EventEmitter<string>();

	@ViewChild('view') view?: ElementRef<HTMLElement>;
	@ViewChild('editor') editor?: ElementRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

	readonly errorId = `editable-cell-error-${nextId++}`;
	editing = false;
	error: string | null = null;

	/** Text the editor was opened with, as the browser normalised it. */
	private initialText = '';

	constructor(private cd: ChangeDetectorRef) {}

	open(event?: Event) {
		event?.preventDefault();
		this.error = null;
		this.editing = true;
		this.cd.detectChanges();
		const element = this.editor!.nativeElement;
		element.value = this.value;
		this.initialText = element.value;
		element.focus();
		if (!(element instanceof HTMLSelectElement)) {
			element.select();
		}
	}

	onEditorKeydown(event: KeyboardEvent) {
		// Enter may only confirm a suggestion of an input method.
		if (event.isComposing) {
			return;
		}
		if (event.key === 'Enter' && !(this.type === 'multiline' && event.shiftKey)) {
			event.preventDefault();
			this.commit(true);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			this.close(true);
		}
	}

	onEditorBlur() {
		// When the user switches to another window, the editor stays the active element and typing can go on later.
		if (document.activeElement !== this.editor?.nativeElement) {
			this.commit();
		}
	}

	commit(refocus = false) {
		// Closing removes the focused editor, which makes the browser fire `blur` once more.
		if (!this.editing) {
			return;
		}
		const element = this.editor!.nativeElement;
		const value = element.value.trim();
		const unchanged = element.value === this.initialText;
		// A half-typed date has an empty value, which must not be taken for clearing the field.
		this.error = element.validity.badInput ? 'Niepełna data' : unchanged ? null : this.validator?.(value) ?? null;
		if (this.error) {
			return;
		}
		this.close(refocus);
		if (!unchanged && value !== this.value.trim()) {
			this.save.emit(value);
		}
	}

	private close(refocus: boolean) {
		this.editing = false;
		this.error = null;
		this.cd.detectChanges();
		if (refocus) {
			this.view?.nativeElement.focus();
		}
	}
}
