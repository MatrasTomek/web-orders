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

## What the reviews found

Two independent reviewers checked the branch; one of them checked the fixes three times. Fixed as a result:

- **Data loss:** the customer form overwrote inline edits; opening a multi-line description removed its line breaks; two overlapping failed edits left an unsaved value on screen; a document could be attached to an order opened during the upload (older defect).
- **Wrong numbers:** `1.200` was read as 1.20; amounts typed in one currency could be added to the other.
- **Usability:** a click that closed one cell was lost for the next one; typing a year in the report moved to 1925; failures were silent after leaving the page or in the last table row.

## Tests

11 generated "should create" specs already failed on `main` for lack of providers and still fail. No other spec fails.

## Older defects fixed on top

- **Order form:** stored dates (milliseconds, ISO text or a Timestamp) are turned into `Date` when an order is opened, so it saves without picking them again. An order also keeps its own client and carrier when their data was changed or deleted later; the dropdown used to clear them. A copied order takes the current customer data instead.
- **Documents-only access:** `AuthService.access$` reads `docsOnly` from `users/{uid}` on every start, so a reload no longer opens the whole application. If that document cannot be read, the user gets full access; the alternative would lock everybody out when the rules forbid the read. Real protection depends on the Firestore rules.
- **Customer form:** a missing email or phone is saved as an empty text instead of `undefined`, which Firestore rejects.
- **Order numbers:** the year `2026` was fixed in the code, so numbers would have repeated from January 2027. Orders are now counted per year of loading, starting from 10.

## Known limits

- A new order gets the number of loaded orders of its loading year plus 10. The number can repeat when an order was deleted, when somebody else added one after the list was loaded, or when the order form is opened directly or reloaded, because that page does not load the orders itself.
- The tables use the `date` pipe directly, which fails for a record whose date is still a Firestore Timestamp (saved before October 2024).
