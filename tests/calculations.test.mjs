import assert from "node:assert/strict";
import test from "node:test";
import {
  daysUntilWedding,
  displayDateToIso,
  effectiveVenuePrice,
  guestAttendanceEstimate,
  isoToDisplayDate,
  paymentsDueSoon,
  venueTotalCost,
  vendorBalance,
} from "../lib/calculations.ts";

const venue = {
  id: "venue-1",
  pricePerGuestAgorot: 25_500,
  minimumCommitment: 300,
};

const fees = [
  { id: "fee-1", venueId: "venue-1", amountAgorot: 450_000, mandatory: true },
  { id: "fee-2", venueId: "venue-1", amountAgorot: 200_000, mandatory: false },
];

test("venue math includes only mandatory extras", () => {
  assert.equal(venueTotalCost(venue, fees), 8_100_000);
  assert.equal(effectiveVenuePrice(venue, fees, 300), 27_000);
});

test("dates round-trip between storage and DD/MM/YYYY display", () => {
  assert.equal(isoToDisplayDate("2027-03-07"), "07/03/2027");
  assert.equal(displayDateToIso("07/03/2027"), "2027-03-07");
  assert.equal(displayDateToIso("31/02/2027"), "");
});

test("attendance estimate respects confirmed and declined groups", () => {
  assert.equal(guestAttendanceEstimate([
    { rsvpStatus: "Confirmed", numberConfirmed: 4, numberInvited: 5 },
    { rsvpStatus: "Declined", numberConfirmed: 0, numberInvited: 2 },
    { rsvpStatus: "Pending", numberConfirmed: 0, numberInvited: 5 },
  ]), 8);
});

test("vendor balance cannot become negative", () => {
  assert.equal(vendorBalance({ agreedPriceAgorot: 100_000, amountPaidAgorot: 120_000 }), 0);
});

test("wedding countdown and due-soon window are deterministic", () => {
  const now = new Date("2027-03-01T09:00:00Z");
  assert.equal(daysUntilWedding("2027-03-07", now), 6);
  assert.equal(paymentsDueSoon([
    { status: "Upcoming", dueDate: "2027-03-05" },
    { status: "Paid", dueDate: "2027-03-06" },
    { status: "Upcoming", dueDate: "2027-04-15" },
  ], 30, now).length, 1);
});
