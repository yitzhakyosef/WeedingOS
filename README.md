# WeddingOS

WeddingOS is a Hebrew-first personal wedding management system for couples. It replaces scattered spreadsheets, notes, files, and chat messages with one practical source of truth for guests, venues, suppliers, money, tasks, dates, documents, notes, and decisions.

The MVP is optimized for one couple managing one wedding. Its relational ownership model already scopes every domain record to a wedding so authentication, couple collaboration, and multiple events can be added without redesigning the core data model.

## What is included

- Premium responsive dashboard with countdown, guest status, budget position, venue favorite, supplier status, tasks, upcoming payments and dates, unresolved decisions, and recent activity
- Guest families/groups, RSVP tracking, search, filters, sorting, bulk delete, CSV import, and CSV export
- Venue comparison cards that always show advertised meal price and effective real price side by side
- Mandatory/optional venue fees, estimated total cost, effective price warning above ₪270, ten-dimension rating, and a 52-question structured venue checklist
- Vendor pipeline with contact information, quotes, agreed price, paid amount, balance, status, rating, and linked documents
- Budget categories with planned, committed, paid, unpaid, category variance, and over-budget highlighting
- Payment tracker with paid/upcoming/overdue status and a 30-day reminder view
- Task tracker with today, week, overdue, and completed views, assignment, priority, status, and vendor/venue links
- Month and list calendar for appointments, tastings, contracts, payments, registration, fittings, and the wedding date
- R2-backed document upload, preview, download, filtering, linking, and deletion
- Searchable, pinnable notes and a decision tracker with options, deadlines, and final choices
- Editable wedding name, date window, estimated attendance, budget, currency, and language
- Confirmation dialogs, friendly validation messages, loading states, and useful empty states
- CSV export for guests, venues, vendors, budget, and payments

## Technology

- Next.js 16, React 19, and TypeScript
- Tailwind CSS 4 foundation plus a custom RTL design system
- Vinext/Vite for Cloudflare-compatible Next.js output
- Cloudflare D1 for durable relational records
- Cloudflare R2 for uploaded document bytes
- Cloudflare Worker API using prepared D1 statements
- Lucide React icons
- Node test runner, TypeScript, and ESLint for verification

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the ownership model, entity relationships, calculation boundary, runtime diagram, and source tree.

The main layers are:

```text
app/                 Next.js composition, metadata and global design system
components/          reusable shell, UI primitives, and feature modules
db/                  executable D1 schema and checked-in SQL migration
lib/                 shared domain types, seed values, and pure calculations
worker/              API routing, CRUD, export, validation, D1 and R2 access
tests/               rendered-shell and calculation tests
```

## Local setup

Requirements:

- Node.js 22.13 or newer
- npm

Install and run:

```bash
npm install
npm run dev
```

Open the exact local address printed by Vinext, normally `http://localhost:3000`.

The Cloudflare Vite plugin creates project-local D1 and R2 development resources. On the first `/api/bootstrap` request the server safely applies `CREATE TABLE IF NOT EXISTS` statements and inserts editable starter data if no wedding exists.

## Environment variables and bindings

The MVP does not require application secrets or a `.env` file.

Cloudflare resource bindings are declared in `.openai/hosting.json`:

- `DB` — D1 relational database
- `WEDDING_FILES` — R2 document bucket

Hosted resource identifiers are owned and injected by Sites. Do not commit production database IDs, credentials, or user data.

## Database setup

The canonical schema lives in two forms:

- `db/schema.ts` contains one prepared statement per table/index for safe runtime initialization.
- `db/migrations/0001_initial.sql` is the inspectable initial migration for deployment and maintenance.
- `drizzle/0001_initial.sql` mirrors that migration in the directory packaged by Sites for hosted D1 provisioning.

All money fields are stored as integer agorot. Dates are ISO `YYYY-MM-DD`, timestamps are UTC ISO-8601, and every core table includes a `wedding_id` boundary.

The starter data includes the March 7–11, 2027 date window, an estimate of 300 guests, and the four supplied venues. Venue prices remain zero and are explicitly labeled as not yet entered; no real-world price was invented.

## Verification

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

`npm test` includes the deployment build because rendered output is tested through the generated Worker.

## Important venue rule

WeddingOS never presents “price per guest” as the real venue price.

```text
venue total = price per guest × minimum commitment + mandatory fees
effective price = venue total ÷ estimated attendance
```

The interface explains the difference and flags an effective price above the configured MVP target of ₪270 per guest.

## CSV import and export

Guest import accepts UTF-8 CSV with common English or Hebrew headings including first name, last name, family/group, phone, email, side, invited count, and notes.

Exports include a UTF-8 BOM for reliable Hebrew opening in Excel and Google Sheets. Monetary fields are exported as integer agorot so precision is not lost.

## Current authentication scope

Authentication is deliberately deferred for the first usable MVP. The schema includes `users`, `wedding_members`, and per-wedding ownership. The API currently resolves the first active wedding. Before public multi-tenant use, add authentication and enforce membership checks for every read, write, export, and file route.

## Roadmap

Not implemented in this MVP:

- RSVP through unique guest links
- WhatsApp invitations and reminders
- Seating and table management
- Gift tracking
- AI contract analysis and AI venue comparison
- Automated reminders
- Multi-user couple collaboration and family access
- Vendor portal
- Wedding-day timeline
- Installable mobile PWA

## Product principles

- Hebrew and RTL are first-class, not a mirrored afterthought.
- Durable wedding data never uses browser storage as its source of truth.
- Financial totals are explainable and derived from visible records.
- Destructive actions require confirmation.
- Seed values remain editable and clearly distinguish known facts from missing details.
