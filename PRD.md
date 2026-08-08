# WeddingOS product requirements

## Product promise

A couple should be able to open WeddingOS every day and answer, within one minute:

- What needs to happen next?
- How many guests are invited and confirmed?
- How much is planned, committed, paid, and still due?
- What payments and appointments are approaching?
- Which venue is currently strongest and what is its effective real price?
- Which suppliers are booked?
- Which decisions remain unresolved?
- Where are the relevant contracts, quotes, and receipts?

## Primary user

One Hebrew-speaking couple planning one Israeli wedding. The MVP assumes ILS, RTL layout, an estimated 300 guests, a date window of March 7–11, 2027, and venue research between Jerusalem and Rehovot.

## Acceptance criteria

1. Every core module reads from and writes to a persistent database.
2. Every core record belongs to a wedding.
3. Users can create, edit, search/filter, and delete records with confirmation where destructive.
4. Guests, venues, vendors, budget, and payments can be exported to CSV.
5. Guest CSV import accepts common Hebrew and English headings.
6. Venue comparisons show advertised and effective price together; effective price includes mandatory fees.
7. Documents are stored outside the relational database while metadata remains searchable.
8. The dashboard derives its values from current records and never displays invented venue prices.
9. The interface works in Hebrew RTL on desktop and mobile.
10. Type checking, linting, automated tests, and the production build pass.

## Deliberate MVP exclusions

No seating plan, WhatsApp integration, RSVP portal, AI analysis, gift tracking, vendor portal, or family access in this release. Authentication is structurally prepared but not exposed yet.

