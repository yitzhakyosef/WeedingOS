# WeddingOS security notes

## MVP posture

WeddingOS currently serves one wedding without a sign-in screen. It is suitable for a private MVP deployment, not public multi-tenant use.

## Implemented controls

- Prepared D1 statements for values and allowlisted table/column mappings
- Server-side required-field and non-negative-number validation
- Per-wedding scoping on reads, updates, deletes, exports, and file downloads
- Maximum document upload size of 15MB
- R2 object keys namespaced by wedding and document IDs
- No credentials, resource IDs, or personal user data committed to the repository
- Exact MIME metadata retained for browser preview/download
- Confirmation UI before destructive record and document actions

## Required before public accounts

- Add an authentication provider and secure session cookies.
- Resolve the active wedding through `wedding_members`, never through the first database row.
- Enforce membership and role checks on every route, including CSV and document endpoints.
- Add upload MIME allowlisting and malware scanning for untrusted users.
- Add rate limits, structured security logging, CSRF review, and backup/restore procedures.
- Review retention and deletion obligations for guest contact and accessibility data.

Report a vulnerability privately to the repository owner. Do not include guest data, live files, credentials, or exploit payloads in public issues.

