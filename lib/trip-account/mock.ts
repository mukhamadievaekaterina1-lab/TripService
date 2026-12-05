import type { TripAccount } from "./types";

export const mockTripAccount: TripAccount = {
  id: "trip-2026-12-711",
  guest: { name: "Белоусова Екатерина", publicId: "220926" },
  hotel: { name: "Hilton", address: "ул. Большая Морская 12" },
  room: { number: "711", type: "Master Room" },
  stay: { checkIn: "2026-12-14", checkOut: "2026-12-23" },
  administrator: { name: "Рита", rating: 4.8 },
  guests: 3,
  rooms: 1,
  totalDueCents: 56000,
  paidCents: 50000,
  balanceCents: 346952,
  dueDate: "2026-12-14",
  barcode: "06158310-5427-471d-af1f-bd9029b",
  card: { first4: "4756", last4: "9018", holder: "EKATERINA BELOUSOVA" },
};

export const mockInsufficientAccount: TripAccount = {
  ...mockTripAccount,
  id: "trip-2026-12-711-insufficient",
  balanceCents: 4000,
};
