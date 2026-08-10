import type { Guest, Payment, Venue, VenueFee, Vendor } from "./domain";

export function formatMoney(agorot: number, compact = false) {
  const shekels = Math.round((Number(agorot) || 0) / 100);
  return new Intl.NumberFormat("he-IL", {
    style: "currency",
    currency: "ILS",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(shekels);
}

export function venueMandatoryFees(venueId: string, fees: VenueFee[]) {
  return fees
    .filter((fee) => fee.venueId === venueId && fee.mandatory)
    .reduce((sum, fee) => sum + fee.amountAgorot, 0);
}

export function venueTotalCost(venue: Venue, fees: VenueFee[]) {
  return (
    venue.pricePerGuestAgorot * venue.minimumCommitment +
    venueMandatoryFees(venue.id, fees)
  );
}

export function effectiveVenuePrice(
  venue: Venue,
  fees: VenueFee[],
  estimatedGuestCount: number,
) {
  if (estimatedGuestCount <= 0) return 0;
  return Math.round(venueTotalCost(venue, fees) / estimatedGuestCount);
}

export function venueOverallScore(venue: Venue) {
  const ratings = [
    venue.ratingPrice,
    venue.ratingFood,
    venue.ratingService,
    venue.ratingLocation,
    venue.ratingParking,
    venue.ratingAppearance,
    venue.ratingAccessibility,
    venue.ratingWinter,
    venue.ratingContract,
    venue.ratingValue,
  ].filter((rating) => rating > 0);
  if (!ratings.length) return 0;
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
}

export function vendorBalance(vendor: Vendor) {
  return Math.max(0, vendor.agreedPriceAgorot - vendor.amountPaidAgorot);
}

export function guestAttendanceEstimate(guests: Guest[]) {
  return guests.reduce((sum, guest) => {
    if (guest.rsvpStatus === "Declined") return sum;
    if (guest.rsvpStatus === "Confirmed") return sum + guest.numberConfirmed;
    return sum + Math.round(guest.numberInvited * 0.82);
  }, 0);
}

export function daysUntilWedding(dateStart: string, now = new Date()) {
  if (!dateStart) return 0;
  const target = new Date(`${dateStart}T12:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / 86_400_000));
}

export function paymentsDueSoon(
  payments: Payment[],
  days = 30,
  now = new Date(),
) {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const until = new Date(from);
  until.setDate(until.getDate() + days);
  return payments.filter((payment) => {
    if (payment.status === "Paid" || !payment.dueDate) return false;
    const due = new Date(`${payment.dueDate}T12:00:00`);
    return due >= from && due <= until;
  });
}

export function dateLabel(value: string, includeYear = false) {
  if (!value) return "ללא תאריך";
  void includeYear;
  return isoToDisplayDate(value);
}

export function dateRangeLabel(start: string, end: string) {
  if (!start) return "טרם נקבע";
  if (!end || start === end) return dateLabel(start, true);
  return `${dateLabel(start, true)}–${dateLabel(end, true)}`;
}

export function isoToDisplayDate(value: string) {
  if (!value) return "";
  const iso = value.slice(0, 10);
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function displayDateToIso(value: string) {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}
