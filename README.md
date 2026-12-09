# Sika Books

Phone-first accounting for individuals and small businesses, Ghana first with a country/currency registry for expansion.

## Included

- Separate business books and owner-scoped access.
- Cash, mobile-money and bank income/expenses.
- Saved customers, balances and linked invoice history.
- Invoices with saved-customer selection, WhatsApp sharing and PDF download.
- Partial payments with date and payment method; each payment creates income and recalculates invoice status atomically.
- Period cash-basis profit/loss, category totals, payment-network breakdown and CSV downloads that open in Excel.
- Existing product/stock and supplier-bill screens are accessible from navigation. Automatic stock deduction is not included.

## Local development

This is a React 19 / TanStack Start project. Use Bun for dependency installation and scripts.

```sh
bun install
cp .env.example .env
bun run dev
```

Fill the two browser configuration values in `.env` using your own backend's public connection configuration. Lovable supplies these automatically for the connected project. A standalone copy still needs a configured backend and OAuth providers; it does not include the hosted database or user accounts. Never put a private service key in a `VITE_` variable.

Database schema and policies are included in `drizzle/migrations`. The Lovable project applies changes with its database migration tool. A new independent deployment must provision an equivalent database and apply the included changes in journal order using its own secure migration process.

```sh
bun run lint
bun run test -- --maxWorkers=2
```

## Accounting boundaries

Reports use recorded cash receipts and payments, not accrual/double-entry accounting. Historical invoices marked paid without a recorded transaction must have their actual payments recorded; the app does not invent income or payment dates. Payments use the invoice currency, which must match the book currency. Tax amounts already stored on invoices are preserved; this phase does not implement Ghana tax filing or validate statutory rates.

Receipt photos, a balance sheet, automatic stock deduction, tax filing/withholding, team roles/audit logs, statement imports, payment-provider links, automated reminders, double-entry, payroll, quotes, recurring invoices and multi-currency ledgers remain outside this phase.

## Verification

Money calculation and routing tests, strict lint and preview compilation are checked. No test user was created at Bless's request. The signed-in create-invoice/payment/export walkthrough remains unverified until an account or test-user approval is available.

The source download excludes live environment files, dependencies, repository metadata and generated build output. It includes an empty `.env.example` for local configuration.