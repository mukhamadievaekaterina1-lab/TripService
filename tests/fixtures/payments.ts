import type {
  AccountRecord,
  PaymentRecord,
} from "@/lib/payments/queries";

export const accountFixture: AccountRecord = {
  id: "account-1",
  balanceCents: 346952,
  remainingCents: 6000,
  dueDate: "2026-12-14",
  roomNumber: "711",
  roomType: "Deluxe",
  hotelName: "Hilton",
  guestName: "Екатерина",
  checkIn: "2026-12-14",
  checkOut: "2026-12-23",
};

export const paidAccountFixture: AccountRecord = {
  ...accountFixture,
  remainingCents: 0,
};

export function paymentFixture(
  overrides: Partial<PaymentRecord> &
    Pick<PaymentRecord, "id" | "amountCents" | "status">,
): PaymentRecord {
  return {
    accountId: "account-1",
    comment: "",
    createdAt: "2026-12-10T10:00:00.000Z",
    paidAt: null,
    bookingId: "booking-1",
    checkIn: "2026-12-14",
    checkOut: "2026-12-23",
    roomNumber: "711",
    roomType: "Deluxe",
    hotelId: "hotel-1",
    hotelName: "Hilton",
    guestId: "guest-1",
    guestName: "Екатерина",
    ...overrides,
  };
}

export const paymentsFixture: PaymentRecord[] = [
  paymentFixture({
    id: "payment-paid",
    amountCents: 50000,
    status: "paid",
    comment: "Оплата при заселении",
    createdAt: "2026-12-05T10:00:00.000Z",
    paidAt: "2026-12-05T12:00:00.000Z",
  }),
  paymentFixture({
    id: "payment-pending",
    amountCents: 1000,
    status: "pending",
    comment: "Проверка",
  }),
];
