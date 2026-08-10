# WeddingOS security notes

## Current private-MVP posture

- Vercel requests are gated by `WEDDINGOS_ACCESS_USER` and `WEDDINGOS_ACCESS_PASSWORD` in `proxy.ts`.
- A Vercel deployment without a configured password fails closed with HTTP 503.
- The current shared credential is appropriate only for a small private MVP, not public or multi-tenant use.
- Supabase tables have RLS enabled with no public policies. The server uses an elevated `sb_secret_...` key and performs the application authorization boundary.

## Implemented controls

- Secret key confined to `server-only` code and Vercel environment variables.
- Allowlisted table/column mappings and server-side required/non-negative validation.
- Per-wedding scoping for reads, writes, exports and file downloads.
- Private Storage bucket, namespaced object keys and 15MB upload limit.
- Excel files parsed in the browser; invalid rows are excluded before bulk submission.
- Destructive actions require confirmation; production responses are not cached.
- `.env*` is ignored except the non-secret example file.

## Required before public accounts

- Replace shared Basic Auth with Supabase Auth and secure sessions.
- Resolve the active wedding through `wedding_members` and enforce roles on every route.
- Add upload MIME allowlisting/malware scanning, rate limiting, CSRF review, audit retention and tested backups.
- Define retention/deletion policy for guest phone, email, accessibility and meal data.

If a Supabase secret leaks, rotate/delete it immediately in Settings → API Keys and update Vercel. Never paste live secrets into Git, issues, chat or client code.
