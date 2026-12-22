# Inline Editing, Margin and Reports Implementation Plan

**Goal:** Inline cell editing, a margin column with a permanent percent, and printable period reports per currency.

**Architecture:** Calculations are pure functions in `src/app/utils`. Firestore access stays in services, reached through NgRx effects. Pages only map state to templates.

**Tech Stack:** Angular 15, NgRx 15, PrimeNG 15, Karma/Jasmine. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-22-inline-edit-margin-reports-design.md`

## Global Constraints

- UI text in Polish, documentation in English.
- Components never call Firestore.
- Prettier: tabs, single quotes, width 140. Existing files are LF in git; keep LF.
- `isDocOnly` records never appear in orders or reports.
- `isFrachtPln` true means PLN, otherwise EUR.

## Review Focus

1. Freight typed as `1 200,50`: parsed as 1200.5, never as 0 or NaN (Task 1).
2. Order on the last evening of a month: stays in that month (Task 1).
3. Failed save after the same cell was edited again: the newer value stays (Task 2).
4. Edit while the table is filtered or on page 3: page, order and filter stay (Task 4).
5. Customer name containing HTML: escaped in the print (Task 5).

## Task 1: Calculations

**Files:** `src/app/utils/{object-path,money,order-finance,report-period,order-report}.ts` with specs.

**Produces:**
- `getPath(obj, path)`, `setPath(obj, path, value)` (immutable), `applyChanges(obj, changes)`, `revertChanges(obj, changes, previous)`
- `parseAmount(raw): number | null`, `toCents(n)`, `formatCents(cents)`
- `orderCurrency(order): 'PLN' | 'EUR'`, `orderFinance(order, percent): { revenue, deduction, cost, margin }` in cents or null
- `PeriodKind = 'month' | 'week' | 'quarter' | 'year' | 'custom'`, `periodRange(kind, anchor)`, `customRange(from, to)`, `shiftAnchor(kind, anchor, step)`, `periodLabel(kind, range)`; ranges are `[start, end)`
- `buildOrderReport(orders, range, dateField, percent): OrderReport`

- [ ] Failing specs, including: 1000 revenue, 5%, 700 cost gives 250; 31 Jan plus one month gives February; ISO week starts on Monday; `0.1 + 0.2` sums to 0.30
- [ ] Implement, run, commit

## Task 2: Store and services

**Files:** order/customer actions, effects, reducers, services; new `settings` slice and `SettingsService`.

**Produces:**
- `patchOrder({ orderId, changes, previous })`, `patchOrderSuccess`, `patchOrderFailure({ orderId, changes, previous, error })`, and the same for customers with `customerId`
- `loadSettings`, `saveSettings({ marginPercent })`, each with Success/Failure
- `selectMarginPercent: number | null`

- [ ] Failing reducer and effect specs: optimistic change, rollback, rollback skipped after a newer edit
- [ ] Implement, run, commit

## Task 3: Editable cell

**Files:** `src/app/shared/editable-cell/*`, exported from `SharedModule`.

**Produces:** `<app-editable-cell [value] [type] [label] [options] [validator] (save)>`, types `text | amount | integer | date | select`; projected content is the read view.

- [ ] Failing spec: Enter saves once, Esc cancels, blur saves, invalid stays open, unchanged does not emit
- [ ] Implement, run, commit

## Task 4: Orders and customers tables

**Files:** `orders-page/*`, new `orders-page/order-columns.ts`, `customers-page/*`, `src/app/utils/sync-rows.ts`.

- [ ] Failing specs: `syncRows` keeps array and row identity; margin column value; detail text toggles its ADR/frigo/fix flag; time of day kept when a date changes
- [ ] Implement, run, commit

## Task 5: Settings, reports, print

**Files:** `pages/settings-page/*`, `pages/reports-page/*`, `services/print.service.ts`, `pages/reports-page/report-print.ts`, routing, nav, start page.

- [ ] Failing specs: default month, totals split by currency, escaped print, blocked popup reported
- [ ] Implement, run, commit

## Task 6: Verification

- [ ] Full test suite compared with the `main` baseline, production build
- [ ] Browser check of every feature
- [ ] Independent review, fixes, second review; record findings in `docs/`
- [ ] Push and pull request
