# Inline editing, margin and period reports

How the features work, what was decided and what the reviews found. The original design and plan are in `docs/superpowers`.

## For users

- **Orders and customers tables:** click a cell to edit it. Enter, Tab or clicking elsewhere saves, Esc cancels. Shift+Enter adds a line in the description. The order number and the profit are not editable. The documents table is read-only.
- **Profit column (`Zysk`):** client freight, minus the percent set in `Ustawienia`, minus carrier freight. The percent is stored per user and applies to all orders, including past ones.
- **Reports (`Zestawienia`):** calendar month by default; week, quarter, year or a custom range on request; by loading or unloading date. Revenue, deduction, carrier costs and profit are summed separately for PLN and EUR. `Drukuj / PDF` opens the print window, as for orders.

## For developers

| Part | Where |
|---|---|
| Calculations (pure functions) | `src/app/utils` |
| Table cell editor | `src/app/shared/editable-cell` |
| Order columns: kind, validation, conversion | `src/app/pages/orders-page/order-columns.ts` |
| Percent | `settings` store slice, `SettingsService`, field `users/{uid}.marginPercent` |
| Print window | `PrintService`, markup in `reports-page/report-print.ts` |

- **Saving a cell:** `patchOrder` / `patchCustomer` writes only the changed fields with Firestore dot paths. The store shows the change at once. `pending-writes.ts` remembers the last confirmed value of every field being saved and returns to it when saving fails.
- **Table rows** are updated in place (`sync-rows.ts`), because a new array makes PrimeNG filter again and jump to page 1.
- **Money** is summed in integer cents. The percent is rounded per order, so printed rows add up to the totals.
- **Text that is not a clear amount** (for example `1.200`) is shown as it is and counted as missing, with a warning. It is never guessed.
- **Old orders** with the currency typed after the amount (`1500 PLN`) are read correctly.

## Requirements outside this repository

Firestore security rules must let a user read and update their own `users/{uid}` document. Otherwise the percent cannot be saved, and the application says so.

## Known limits, present before this work

- `docsMode$` is kept in memory only, so a documents-only user who reloads the page passes `AuthGuard`. Real protection depends on the Firestore rules.
- Saving the customer form for a customer without an email or phone sends `undefined`, which Firestore rejects.

