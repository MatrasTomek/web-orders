# Accounts and the documents collection

## Accounts

There is no registration. The form was removed, but that alone closes nothing: the Firebase API key is public, so anybody can still create an account. Therefore an account opens the application only when it has a document `users/{uid}`, and nobody can create that document for themselves (`docs/firestore.rules`). Any other account sees "To konto nie ma dostępu do aplikacji" and reads no data.

To add a user in the Firebase console:

1. Authentication > Users > Add user. Copy the User UID.
2. Firestore Database > `users` > Add document, with the UID as the document ID and the text fields `name`, `email` and `phone`.
3. For access to the documents only, add the field `docsOnly` of type boolean with the value `true`.

Creating accounts can also be switched off: Authentication > Settings > User actions > Enable create (sign-up). It is a second lock and is not required. It would also stop `AuthService.createDocsUser`, whose menu entry is hidden now.

## Documents

Documents-only users used to read whole orders, freights included, because Firestore cannot hide single fields. They now read only the collection `documents`:

- For an order, `documents/{order id}` holds a copy of the carrier name, route, dates and file address. `OrderService` writes it in one batch with the order, so either both are saved or none. The rules refuse any other field and refuse a new order without its record.
- A document without an order exists only in `documents`, with `isDocOnly: true`.
- A documents-only user may attach or replace a file and add a document without an order. The address is written to the order too, without the right to read it.

To show another field on the documents page, add it to `IDocumentRecord`, `COPIED_FIELDS` in `utils/document-record.ts` and `onlyPublicFields` in the rules, and delete `migrations/documents` so that it is copied from the older orders. Copying again is safe: orders are read afresh, and existing records of documents without an order are left alone.

**Older orders** are copied by the application when the first user with full access loads the orders. The document `migrations/documents` marks it as done. The orders are not changed, and older documents without an order also stay in `orders`, where every list skips them.

## Deployment

1. In `users`, check that everybody who should have access has a document with their UID, that documents-only accounts have `docsOnly: true`, and that no stranger is there. **An account without a document is locked out**, also one that used the documents login so far.
2. Publish the rules and deploy the application right after. In between, the documents page of the old version does not work, and orders cannot be added or deleted.
3. Look at `users` once more. Until the rules were published, a stranger could still have created a document there, and it would give them full access.
4. Log in with full access and open `Zlecenia` once. The documents page is empty until then.
5. Everybody reloads the application. An old tab cannot add or delete orders, and what it changes in an existing order (route, dates, file) would not reach the documents page. If that happened, delete `migrations/documents` and open `Zlecenia` again.

If the application is deployed before the rules, orders can still be saved, but the documents page does not load and documents without an order cannot be added.

## Tests

The rules and the real `OrderService` and `DocumentRecordService` were run together in the Firestore emulator: strangers, documents-only and full users, copying of 1000 orders, and older rules without the new collections. Nothing was run against the production project.
