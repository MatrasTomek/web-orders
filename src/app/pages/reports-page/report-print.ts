import { escapeHtml } from 'src/app/services/print.service';
import { formatCents, formatPercent } from 'src/app/utils/money';
import { CurrencyReport, OrderReport, ReportDateField } from 'src/app/utils/order-report';
import { DateRange, formatDate, rangeLabel } from 'src/app/utils/report-period';

export interface ReportPrintData {
	label: string;
	range: DateRange;
	dateField: ReportDateField;
	percent: number | null;
	report: OrderReport;
	printedAt: Date;
}

export function buildReportHtml({ label, range, dateField, percent, report, printedAt }: ReportPrintData): string {
	const dateName = dateField === 'loadDate' ? 'załadunku' : 'rozładunku';
	const deduction = percent === null ? 'Potrącenie' : `Potrącenie (${formatPercent(percent)})`;
	const noPercent =
		percent === null ? '<p class="note">Nie udało się wczytać procentu z ustawień, dlatego zysk nie jest policzony.</p>' : '';
	const undated = report.undated ? `<p class="note">Zlecenia bez daty, nieujęte w żadnym okresie: ${report.undated}</p>` : '';

	return `<!doctype html>
<html lang="pl">
<head>
	<meta charset="UTF-8" />
	<title>Zestawienie zleceń ${escapeHtml(label)}</title>
	<style>
		* { box-sizing: border-box; }
		body { margin: 0; font-family: Arial, Helvetica, sans-serif; background: #f3f4f6; color: #111827; font-size: 11px; }
		.page { width: 297mm; min-height: 210mm; margin: 0 auto; background: white; padding: 10mm 12mm; }
		.company { line-height: 1.5; }
		h1 { text-align: center; font-size: 22px; margin: 12px 0 4px; }
		.period { text-align: center; font-size: 13px; line-height: 1.6; margin-bottom: 16px; }
		h2 { font-size: 14px; margin: 20px 0 6px; break-after: avoid; }
		table { width: 100%; border-collapse: collapse; }
		thead { display: table-header-group; }
		tr { break-inside: avoid; }
		th, td { border: 1px solid #d1d5db; padding: 5px 7px; text-align: left; overflow-wrap: anywhere; }
		th { background: #f9fafb; }
		.number { text-align: right; white-space: nowrap; }
		.total td { font-weight: 700; border-top: 2px solid #111827; }
		.note { color: #b91c1c; font-weight: 700; }
		.printed { margin-top: 16px; color: #374151; }
		@page { size: A4 landscape; margin: 10mm; }
		@media print { body { background: white; } .page { margin: 0; padding: 0; width: auto; min-height: auto; } }
	</style>
</head>
<body>
	<div class="page">
		<div class="company">
			<strong>Wiesław Dulowski Przedsiębiorstwo Handlowe "Omega"</strong><br />
			Bolesława Prusa 22, 58-310 Szczawno-Zdrój<br />
			NIP: PL8861111165
		</div>
		<h1>Zestawienie zleceń</h1>
		<div class="period"><strong>${escapeHtml(label)}</strong><br />${rangeLabel(range)}, według daty ${dateName}</div>
		${noPercent}
		${undated}
		<h2>Podsumowanie</h2>
		<table>
			<thead>
				<tr>
					<th>Waluta</th>
					<th class="number">Liczba zleceń</th>
					<th class="number">Przychód</th>
					<th class="number">${deduction}</th>
					<th class="number">Koszty przewoźników</th>
					<th class="number">Zysk</th>
				</tr>
			</thead>
			<tbody>${report.currencies.map(summaryRow).join('')}</tbody>
		</table>
		${report.currencies.map((group) => detailsSection(group, dateName, deduction)).join('')}
		<div class="printed">Wydrukowano: ${formatDate(printedAt)}</div>
	</div>
</body>
</html>`;
}

function numberCells(...amounts: (number | null)[]): string {
	return amounts.map((amount) => `<td class="number">${formatCents(amount)}</td>`).join('');
}

function summaryRow({ currency, rows, revenue, deduction, cost, margin }: CurrencyReport): string {
	return `<tr><td><strong>${currency}</strong></td><td class="number">${rows.length}</td>${numberCells(revenue, deduction, cost, margin)}</tr>`;
}

function detailsSection(group: CurrencyReport, dateName: string, deduction: string): string {
	const rows = group.rows.map((row) => {
		const texts = [row.orderNumber, formatDate(row.date), row.client, row.carrier, row.route];
		return `<tr>${texts.map((text) => `<td>${escapeHtml(text)}</td>`).join('')}${numberCells(
			row.revenue,
			row.deduction,
			row.cost,
			row.margin,
		)}</tr>`;
	});
	const incomplete = group.incomplete
		? `<p class="note">Zlecenia z brakującym lub niepoprawnym frachtem: ${group.incomplete}. W sumach brakująca kwota liczy się jako 0.</p>`
		: '';

	return `
		<h2>Zlecenia w ${group.currency}</h2>
		${incomplete}
		<table>
			<thead>
				<tr>
					<th>Numer</th>
					<th>Data ${dateName}</th>
					<th>Klient</th>
					<th>Przewoźnik</th>
					<th>Trasa</th>
					<th class="number">Przychód</th>
					<th class="number">${deduction}</th>
					<th class="number">Koszt</th>
					<th class="number">Zysk</th>
				</tr>
			</thead>
			<tbody>
				${rows.join('')}
				<tr class="total"><td colspan="5">Razem ${group.currency}</td>${numberCells(group.revenue, group.deduction, group.cost, group.margin)}</tr>
			</tbody>
		</table>`;
}
