# WeddingOS contributor guide

## Product invariants

- Hebrew RTL behavior is first-class on every screen and breakpoint.
- User-facing date input, labels and exports use `DD/MM/YYYY`; PostgreSQL stores semantic `DATE` values.
- Persistent records belong in Supabase PostgreSQL and uploaded bytes in the private Supabase Storage bucket.
- Every core record is scoped to a wedding.
- Store money as integer agorot and reject negative values.
- Show advertised and effective venue prices together; effective price includes mandatory fees.
- Confirm destructive actions and never commit secrets or personal wedding data.

## Source responsibilities

- `app/` — Next.js composition, route handlers, metadata and global RTL styles.
- `components/` — product modules and shared UI primitives.
- `lib/server/` — allowlisted API validation, Supabase database access and private file access.
- `lib/` — domain types, seed templates and pure calculations.
- `supabase/migrations/` — canonical production database and Storage migrations.
- `tests/` — pure logic and source-contract tests.

## Required checks

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
npm audit
```

Update README, PRD, WORK_LOGIC, SECURITY and CHANGELOG when behavior or data flow changes materially.

## Deployment

Preserve standard Next.js compatibility for Vercel. Keep Supabase secret keys server-only. Production must define `WEDDINGOS_ACCESS_PASSWORD` until full Supabase Auth membership enforcement replaces the shared access gate.
