# WeddingOS runtime and data logic

## Startup

1. The browser requests `/api/bootstrap` through the shared access gate.
2. The Next.js server creates a server-only Supabase admin client.
3. If no wedding exists, editable demo data is inserted.
4. Missing venue checklists are generated from the canonical template.
5. The complete wedding aggregate and recent activity are returned.

## Writes and imports

Forms validate immediate constraints. The server repeats authoritative validation, maps allowlisted camelCase fields to snake_case columns, scopes writes to the active wedding and records activity. Guest Excel/CSV is parsed locally, Hebrew/English headers and side names are normalized, invalid rows are shown, and approved rows are inserted through one bulk API call.

## Dates and money

People enter and see dates as `DD/MM/YYYY`. API payloads and PostgreSQL `DATE` values remain canonical for correct comparison. Exports convert date columns back to `DD/MM/YYYY`. Money is stored as integer agorot and displayed in ILS.

## Files

Bytes go to the private `wedding-documents` Supabase Storage bucket. PostgreSQL stores the original name, MIME type, size, link fields and notes. Downloads are streamed through the authorized server route; deletion removes both object and metadata.

## Attendance and venue math

Confirmed groups contribute the confirmed count, declined groups zero and unanswered groups 82% of invited guests. Venue total is advertised meal price times minimum commitment plus mandatory fees; effective price divides that total by estimated attendance.
