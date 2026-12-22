import { Injectable } from '@angular/core';

export function escapeHtml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#039;');
}

/** Opens a document in a new window with the print dialog, where it can be saved as PDF. */
@Injectable({
	providedIn: 'root',
})
export class PrintService {
	private printWindow: Window | null = null;

	/** Returns false when the browser has blocked the window. */
	print(html: string): boolean {
		this.printWindow?.close();
		const printWindow = window.open('', '_blank', 'width=1200,height=900');
		this.printWindow = printWindow;
		if (!printWindow) {
			return false;
		}
		printWindow.document.write(html);
		printWindow.document.close();
		printWindow.focus();
		// The window needs a moment to lay the document out.
		setTimeout(() => printWindow.print(), 300);
		return true;
	}
}
