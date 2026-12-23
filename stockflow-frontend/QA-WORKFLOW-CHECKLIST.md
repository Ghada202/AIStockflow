# StockFlow V6 — Manual Commercial Workflow Acceptance

Run these scenarios against a **dedicated test database** with synthetic
customers, suppliers, products, warehouses and user accounts. Do not use
production data. Record the actual result, screenshots only when they
contain synthetic data, and the relevant backend error/status.

The Playwright suite in this package is intentionally read-only. The
following business scenarios require controlled data and are the remaining
write-flow acceptance tests.

## Preparation

- Spring Boot API is running on the configured V6 URL.
- Test database migrated to V6, application data seeded.
- Create one ADMIN, one MANAGER, and one EMPLOYEE test account.
- Create an active supplier, customer, warehouse, and active product with
  a known starting warehouse quantity of at least 10.
- Record initial stock, invoice count, and balances before every mutation.
- Do not assume order totals: use backend authoritative persisted totals.

## Purchase and stock receipts (management and employee)

| ID | Action | Expected |
|---|---|---|
| PO-01 | Admin opens purchase orders, enters supplier, warehouse, product and qty 5, saves draft. | Status DRAFT, reference unique, stock unchanged. |
| PO-02 | Edit draft quantity/price; cancel form then reload. | Cancelled edits do not persist; saved changes do. |
| PO-03 | Confirm the draft. | CONFIRMED, stock unchanged; no reception yet. |
| PO-04 | Employee opens summaries and receives 2 units. | PARTIALLY_RECEIVED, stock +2, remaining 3. No internal purchase price shown to Employee. |
| PO-05 | Attempt to receive 4 remaining units. | UI and/or backend rejects over-reception; stock unchanged. |
| PO-06 | Receive last 3 units. | RECEIVED, stock +5 from baseline, remaining 0. |
| PO-07 | Revisit receipt detail and history; refresh dashboard/reports. | History totals equal actual receipts; counts/status current. |
| PO-08 | Attempt cancel after reception. | Rejected; no stock reversal or financial loss by cancellation. |
| PO-09 | Create and confirm a separate eligible unpaid/unreceived purchase and cancel it. | CANCELLED; stock unchanged. |

## Sales and invoice workflow

| ID | Action | Expected |
|---|---|---|
| SO-01 | Employee opens sales and saves draft for 2 units. | DRAFT; stock and invoice count unchanged. |
| SO-02 | Edit own draft; try accessing another employee's draft edit. | Own allowed, other employee's edit denied by server. |
| SO-03 | Try confirm sale exceeding warehouse stock. | Rejected, no invoice or stock movement committed. |
| SO-04 | Confirm valid draft. | CONFIRMED, stock -2, exactly one linked invoice. |
| SO-05 | Retry confirmation of same sale through the supported UI/API workflow. | No additional stock deduction or duplicate invoice. |
| SO-06 | Navigate sale → invoice detail → PDF → payment screen. | Correct IDs and frozen invoice/party/company data, valid PDF. |
| SO-07 | Attempt cancel confirmed sale. | Rejected; returns/credit-note workflow is outside current scope. |
| SO-08 | Cancel separate draft sale. | CANCELLED; stock unchanged. |

## Customer and supplier payments

| ID | Action | Expected |
|---|---|---|
| PY-01 | Record a TND payment strictly below invoice remaining amount. | PARTIALLY_PAID, paid/remaining values agree with backend. |
| PY-02 | Record the exact remaining amount. | PAID, remaining 0. |
| PY-03 | Try an excess, zero or negative payment. | Rejected; no payment record or balance change. |
| PY-04 | Test network interruption/retry using the same request key and payload in a controlled test setup. | Original result returned; no duplicate payment. |
| PY-05 | Retry same key with modified payload (backend integration test). | Conflict/rejection; original amount unchanged. |
| PY-06 | Management records a partial supplier payment against confirmed purchase. | History and backend balance updated; no stock movement. |
| PY-07 | Employee opens supplier-payment route manually and calls its endpoint using test JWT. | /403 in frontend and 403 from backend. |
| PY-08 | Verify payment panels, dashboard, invoice and report after reload. | Authoritative balance agrees across views. |

Never repeatedly click payment submit in production to test idempotency.
Run payment tests only on synthetic documents. Backend automated
integration tests should remain the source of truth for transactional
behavior and request-key conflict handling.

## Reporting and permissions

| ID | Action | Expected |
|---|---|---|
| RE-01 | Admin/Manager opens dashboard and generates each report. | All six report types; financial columns correct. |
| RE-02 | Employee opens dashboard and reports. | Operational KPIs only; no management request, no finance in export. |
| RE-03 | Generate payment report covering payment on an older invoice. | Payment appears by paidAt even if invoice issued outside period. |
| RE-04 | Test exact date boundaries in Tunisia timezone and 0.001 TND. | Date inclusion and three-decimal values correct. |
| RE-05 | Generate report spanning >100 documents. | All pages included, local table page size does not affect export. |
| RE-06 | Download CSV and XLSX, inspect rows and columns. | Actual XLSX workbook; CSV text cannot initiate formula on open; correct numeric TND values. |
| RE-07 | Edit filters before regenerating. | Previous results cannot be exported under changed filters. |
| RE-08 | Simulate dropped request or 500 during a later page. | Error displayed; no partial report or misleading zero. |
| RE-09 | Switch Admin → logout → Employee in same browser. | Previous financial data not displayed; unauthorized routes blocked. |
| RE-10 | Try accessing deep link with invalid/nonexistent document ID. | Appropriate not-found/error handling, no app crash. |

## Release gate

- npm run build passes (TypeScript + Vite).
- All 30 pure regression tests pass.
- All 31 Vitest React/API tests pass.
- Playwright guest + all configured role cases pass; skipped credential
  cases are not counted as passed.
- Seeded export test passes with STOCKFLOW_E2E_EXPORTS=1.
- Every mutation workflow above passes on the dedicated test database.
- Inspect DevTools: no unexpected 401/403 or 500 on allowed routes,
  no sensitive management response fetched for Employee.
- Mobile layout (375px and 768px), keyboard navigation and dark mode
  reviewed; every modal can close safely, forms show validation.
- No credentials, downloaded reports or test-result artifacts in Git.

If a test fails, preserve the assertion and diagnose the application or
fixture. Do not make a genuine failure disappear by deleting the test.
