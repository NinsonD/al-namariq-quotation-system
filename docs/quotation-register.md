# Quotation serials, register and reports

New quotations receive their reference only when the first save succeeds:

- KNAUF: `ANM-KNF-2026-000001`
- SKYLINE: `ANM-SKY-2026-000001`
- GYPSEMNA: `ANM-GYP-2026-000001` (reserved for its future quotation workflow)

Each brand has its own annual counter. The year is the save year in Asia/Dubai, independent of an editable document date. Opening a form does not reserve a serial. Failed transactions roll back the counter increment. Concurrent requests use atomic database increments, unique constraints and bounded retries. Editing a quotation cannot change its reference. Deleting it leaves its register entry and serial reserved.

Existing quotations keep their original references. The import assigns a separate tracking serial where necessary; both appear in the register. Original save dates and values are retained. `scripts/initialize-quotation-register.ts` is idempotent and runs during database initialization after the catalog initializer. Reports also ensure the existing records have been registered. No earlier revision history is fabricated.

Creation, updates, status changes and deletion write a summary snapshot and actor in `QuotationEvent`, within the same transaction as the source change. These are financial and metadata snapshots, not complete historical copies of every material row. Deleted source records remain visible through the optional deleted-history filter.

`/reports` and `/api/reports/quotations` combine all registered brands. Filters cover brand, status, original saved date, salesperson, serial, original reference, customer, project and system. Date endpoints are inclusive Dubai calendar days. Tables paginate at 25 records; exports include every matching record, not just the visible page.

Active value excludes cancelled and deleted quotations. Approved value is the approved subset. Both exclude VAT and represent quotation value, not booked revenue. All summaries, monthly and salesperson breakdowns, and exported rows use the same filters. CSV escapes formula-like text; Excel writes user text as string cells and values as numbers. Report access requires the existing authenticated account permissions.

Verification:

- `npm run test:reports`: filters, invalid dates, Dubai date/year boundaries and CSV escaping.
- `tests/quotation-register-http.ts`: requires an isolated SQLite URL containing `register-test.db` and an isolated app on port 3101. Verifies concurrent numbering, rollback, annual/brand separation, serial immutability, status/deletion history, report totals, filtering and complete CSV/Excel exports. It intentionally consumes serials and refuses the real database.
- Authentication, SKYLINE workbook fixtures, and existing Knauf workbook regressions remain separate checks.
