import type { PaymentStatus, TripAccount } from "./types";

export function remainingCents(account: TripAccount): number {
  return Math.max(account.totalDueCents - account.paidCents, 0);
}

export function shortfallCents(account: TripAccount): number {
  return Math.max(remainingCents(account) - account.balanceCents, 0);
}

export function canPayFromBalance(account: TripAccount): boolean {
  return shortfallCents(account) === 0;
}

export function isPaid(account: TripAccount): boolean {
  return remainingCents(account) === 0;
}

export function paymentStatus(account: TripAccount): PaymentStatus {
  if (isPaid(account)) return "paid";
  return canPayFromBalance(account) ? "pending" : "insufficient";
}

export function primaryActionLabel(account: TripAccount): string {
  const status = paymentStatus(account);
  if (status === "paid") return "Оплачено";
  return status === "pending" ? "Оплатить остаток" : "Пополнить и оплатить";
}

const moneyWithCents = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const moneyWithoutCents = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 0,
});

export function formatMoney(cents: number): string {
  const value = cents / 100;
  const formatted = Number.isInteger(value)
    ? moneyWithoutCents.format(value)
    : moneyWithCents.format(value);
  return `${formatted} $`;
}

export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}
