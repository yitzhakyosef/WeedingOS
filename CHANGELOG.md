# Changelog

## 0.2.0 — Vercel, Supabase, Excel and readability

- Moved the complete project and local working data to `C:\Users\Isaac\Desktop\Isaac\Vibe Coding\WeddingOS`.
- Migrated the runtime from Vinext/Cloudflare D1/R2 to standard Next.js for Vercel and Supabase PostgreSQL/Storage.
- Added the canonical Supabase migration, private document bucket and server-only secret-key client.
- Added a fail-closed production access gate and documented Vercel environment setup.
- Standardized all date entry, display and export as `DD/MM/YYYY` while retaining semantic database dates.
- Increased the typography baseline, small labels, form controls, navigation controls and touch targets for readability.
- Added Excel/CSV guest import with downloadable `.xlsx` template, Hebrew/English header aliases, separate family/group fields, side normalization, preview, error reporting and bulk insert.
- Removed vulnerable SheetJS usage in favor of audited read/write Excel libraries.
- Updated tests and deployment documentation; production Next.js build and dependency audit pass.

## 0.1.0 — WeddingOS MVP

- Added the Hebrew RTL dashboard and guest, venue, vendor, budget, payment, task, date, document, note, decision and settings modules.
- Added venue effective-price calculations, validation, activity tracking and responsive layouts.
