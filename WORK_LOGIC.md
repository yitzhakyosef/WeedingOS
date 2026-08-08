# WeddingOS runtime and data logic

## Startup

1. The client requests `/api/bootstrap`.
2. The Worker applies idempotent D1 schema statements.
3. If no wedding exists, editable demo data is inserted.
4. Venue checklists are lazily created from the canonical question template.
5. The API returns the wedding aggregate, module records, decision options, and recent activity.

## Writes

Client forms validate required types and non-negative numbers. The Worker repeats authoritative validation, maps camelCase API fields to snake_case columns, uses prepared statements, scopes records to the active wedding, updates timestamps, and appends an activity entry. The client refreshes the aggregate after success.

## Money

All persisted money uses integer agorot. UI inputs show shekels and convert once at the form boundary. Display helpers use the Hebrew ILS formatter.

## Venue comparison

Only fees marked mandatory affect total and effective price. Optional costs remain visible but excluded. Rating averages ignore dimensions that have not been rated. Checklist progress is completed items divided by total items for that venue.

## Attendance

Confirmed groups contribute their confirmed count. Declined groups contribute zero. Other groups contribute 82% of invited guests as a planning estimate. Explicit wedding expected guest count is used when the guest list has no estimate yet.

## Files

Upload bytes go to `WEDDING_FILES` in R2 under a wedding/document key. D1 stores the title, original filename, MIME type, byte size, links, timestamp, and notes. Deleting a document removes both the R2 object and its D1 metadata.

## Future identity boundary

The current resolver selects the first wedding for single-couple use. Authentication will replace this with a session user, `wedding_members` lookup, and membership authorization on every API and export route.

