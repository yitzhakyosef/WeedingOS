# WeddingOS architecture

## Product shape

WeddingOS is a Hebrew-first, right-to-left planning workspace. The MVP is optimized for one couple and one wedding, while every domain record is scoped by `wedding_id` and the identity boundary is represented by `users` and `wedding_members`. That keeps the initial experience simple without baking a single-user assumption into the data model.

## Runtime architecture

```text
Next.js / React client
  ├─ RTL app shell and responsive navigation
  ├─ dashboard aggregations
  ├─ reusable tables, cards, badges, dialogs, forms and empty states
  └─ feature modules
          │ JSON / multipart requests
          ▼
Cloudflare Worker API
  ├─ validation and friendly error responses
  ├─ wedding ownership boundary
  ├─ prepared SQL statements
  ├─ CSV export responses
  └─ document upload/download routes
          │
          ├─ D1 (relational records and document metadata)
          └─ R2 (uploaded document bytes)
```

The client never treats browser storage as authoritative. A first-run seed is inserted into D1, and subsequent reads and writes are durable.

## Relational schema

All primary keys are stable text UUIDs. Money is stored as integer agorot to avoid floating-point errors. Boolean values use SQLite integers (`0`/`1`). Dates use ISO `YYYY-MM-DD`; timestamps use ISO-8601 UTC.

| Entity | Important columns | Relationships |
| --- | --- | --- |
| `users` | email, display_name | future authentication identity |
| `weddings` | name, date_start, date_end, expected_guests, budget_agorot, currency, language | root aggregate |
| `wedding_members` | wedding_id, user_id, role | future couple/family collaboration |
| `guest_groups` | wedding_id, name | groups many guests/families |
| `guests` | names, side, RSVP, invited/confirmed counts, meals, accessibility, transport, table | belongs to wedding and optional guest group |
| `venues` | contact, capacity, advertised meal price, commitment, evaluation ratings, favorite flag | belongs to wedding |
| `venue_fees` | venue_id, name, amount, mandatory | belongs to venue |
| `venue_checklist_items` | venue_id, section, label, answer, completed | belongs to venue |
| `vendors` | category, contact, quoted/agreed/deposit/paid amounts, due date, status, rating | belongs to wedding |
| `budget_items` | category, planned/actual/paid amounts, vendor, due date | belongs to wedding; optionally vendor |
| `payments` | vendor, amount, dates, method, status, receipt | belongs to wedding; optionally vendor/document |
| `tasks` | title, category, assignee, priority, due date, status, linked vendor/venue | belongs to wedding |
| `event_dates` | title, type, start/end, location, linked vendor/venue | belongs to wedding |
| `documents` | storage key, title, type, MIME type, size, links and notes | D1 metadata; bytes in R2 |
| `notes` | category, title, body, pinned | belongs to wedding |
| `decisions` | title, deadline, status, notes, final option | belongs to wedding |
| `decision_options` | decision_id, label, notes, selected | belongs to decision |
| `activity_log` | entity type/id, action, summary | belongs to wedding; powers recent activity |

Delete behavior is explicit: deleting a wedding cascades through owned records; deleting a venue, vendor, or document nulls optional cross-links where retaining the dependent record is safer.

## Calculation boundary

Pure, reusable helpers in `lib/calculations.ts` provide:

- `venueTotalCost = advertised meal price × minimum commitment + mandatory fees`
- `effectiveVenuePrice = venue total cost ÷ estimated attendance`
- budget remaining and unpaid commitment totals
- vendor remaining balance
- guest attendance estimate
- days until the start of the wedding window
- payments due within a configurable period

The venue UI always displays advertised and effective price together, including the mandatory-fee explanation and a warning above ₪270 per guest.

## Planned source structure

```text
app/
  layout.tsx                 metadata, Hebrew document direction
  page.tsx                   application composition and data lifecycle
  globals.css                design system and responsive RTL layout
components/
  app-shell.tsx              navigation, header, mobile drawer
  ui.tsx                     shared stat/table/badge/dialog/form primitives
  dashboard.tsx              summary and quick actions
  data-modules.tsx           guests, vendors, budget, payments, tasks
  venue-module.tsx           venue comparison, fees and checklist
  planning-modules.tsx       calendar, documents, notes, decisions, settings
db/
  schema.ts                  ordered D1 schema statements
  migrations/0001_initial.sql
drizzle/
  0001_initial.sql           deployment-packaged D1 migration mirror
lib/
  calculations.ts            pure financial/date/attendance helpers
  domain.ts                  shared TypeScript domain model and metadata
  seed.ts                    editable demo seed
worker/
  api.ts                     API routing, validation, CRUD, export and R2
  index.ts                   image handling plus WeddingOS API entry
tests/
  calculations.test.mjs
  rendered-html.test.mjs
```

## MVP decisions

- Authentication is intentionally deferred, but schema ownership and a single wedding boundary are in place. The API resolves the seeded wedding until authentication is added.
- The primary calendar experience is a practical month/list hybrid rather than a dependency-heavy calendar library.
- Files use R2; metadata remains queryable in D1. Preview is enabled for browser-supported MIME types.
- Forms use client-side field constraints plus server-side validation. The server remains authoritative.
- CSV is the portable export format for guests, venues, vendors, budget and payments.
