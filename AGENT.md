# WeddingOS contributor guide

## Product invariants

- Hebrew RTL behavior is first-class on every screen and breakpoint.
- Persistent product records belong in D1; uploaded bytes belong in R2. Browser storage is only for non-authoritative device preferences.
- Every core record is scoped to a wedding.
- Store money as integer agorot and reject negative values.
- Never present venue meal price as the real venue price. Show advertised and effective prices together.
- Effective venue price includes mandatory fees and uses the current attendance estimate.
- Do not invent real prices for seeded venues.
- Confirm destructive actions and preserve linked records through nullable foreign keys where appropriate.

## Source responsibilities

- `app/` — composition, metadata, and global RTL styles
- `components/` — product modules and shared UI primitives
- `db/` — schema statements and migrations
- `lib/` — domain types, seed templates, and pure calculations
- `worker/` — API, validation, persistence, exports, and files
- `tests/` — pure logic and rendered deployment output

## Required checks

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

Update README, PRD, WORK_LOGIC, SECURITY, and CHANGELOG when behavior or data flow changes materially.

## Deployment

Preserve the Vinext/Vite Cloudflare structure, the Sites plugin, `.openai/hosting.json`, and Worker entry point. D1 and R2 bindings are `DB` and `WEDDING_FILES`.

