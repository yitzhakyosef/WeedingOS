# WeddingOS product requirements

## Product promise

A Hebrew-speaking couple can see what is next, who is invited, what is confirmed, how much is planned/paid/due, which venue and suppliers are strongest, and where every relevant document is stored.

## Acceptance criteria

1. Every core module reads from and writes to Supabase PostgreSQL and every row belongs to a wedding.
2. User-facing dates are entered, displayed and exported as `DD/MM/YYYY`.
3. The interface remains readable at normal zoom, with a 16px baseline and usable touch targets.
4. Guests can be imported from Excel/CSV with name, family assignment, group and side; phone is optional.
5. Import shows a preview and rejects malformed names/sides before data is committed.
6. Guests, venues, vendors, budget and payments can be exported to Hebrew-compatible CSV.
7. Documents are stored privately outside the relational database while metadata remains searchable.
8. Venue comparisons show advertised and effective price together; mandatory fees affect effective price.
9. The production app deploys as standard Next.js on Vercel and fails closed without an access password.
10. Type checking, linting, automated tests, production build and dependency audit pass.

## Deliberate MVP exclusions

No seating plan, WhatsApp integration, RSVP portal, AI contract analysis, gift tracking, vendor portal or multi-user accounts. Full Supabase Auth is planned; the private MVP currently uses a shared access credential.
