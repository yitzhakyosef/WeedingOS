# WeddingOS architecture

## Runtime

```text
Browser (Hebrew RTL React UI)
  │ relative JSON / multipart requests
  ▼
Vercel / Next.js route handler
  ├─ allowlisted CRUD and validation
  ├─ Excel bulk guest import
  ├─ CSV export with DD/MM/YYYY dates
  └─ private document upload/download
          │
          ├─ Supabase PostgreSQL (records and file metadata)
          └─ Supabase Storage (private document bytes)
```

`proxy.ts` applies a shared Basic Auth gate to pages and APIs. On Vercel, a missing access password fails closed. The Supabase secret key is imported only from `server-only` code and bypasses RLS; therefore no route may be exposed without an authorization layer.

## Data boundaries

All primary keys are stable text UUIDs and all domain rows include `wedding_id`. Money is an integer number of agorot. PostgreSQL `DATE` provides canonical storage and sorting; `DateInput` converts `DD/MM/YYYY` to ISO at the API boundary and calculation/export helpers convert it back for people.

Guests contain distinct `family_name` and `group_name` columns. Excel import is parsed in the browser, previewed, normalized, then sent to a single bulk endpoint in chunks of at most 500 database rows. Supported sides are `Groom`, `Bride` and `Mutual`.

Documents are stored under `<wedding-id>/<document-id>/<sanitized-name>` in a private bucket. Metadata remains queryable in PostgreSQL. Deleting a document removes both object and metadata.

## Main source tree

```text
app/
  api/[...segments]/route.ts  Vercel API entry point
  page.tsx                    data lifecycle and feature composition
  globals.css                 responsive RTL design system
components/                   modules and reusable UI
lib/
  calculations.ts             money, attendance and date helpers
  domain.ts                   shared TypeScript model
  server/                     Supabase admin client and API implementation
supabase/migrations/          canonical PostgreSQL schema
proxy.ts                      production access gate
tests/                        automated contracts and calculations
```

## Current identity scope

The current private MVP resolves the first wedding and uses one shared HTTP Basic credential. `users` and `wedding_members` preserve the future ownership model. Before multi-user or public use, replace the shared gate with Supabase Auth and check membership/role on every API, export and file route.
