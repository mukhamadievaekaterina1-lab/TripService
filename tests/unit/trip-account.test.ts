import { expect, test } from "vitest";
import {
  canPayFromBalance,
  formatDate,
  formatMoney,
  isPaid,
  paymentStatus,
  primaryActionLabel,
  remainingCents,
  shortfallCents,
} from "@/lib/trip-account/calc";
import { mockInsufficientAccount, mockTripAccount } from "@/lib/trip-account/mock";

test("остаток считается от суммы брони и оплаченного", () => {
  expect(remainingCents(mockTripAccount)).toBe(6000);
});

test("оплата доступна, если баланса хватает", () => {
  expect(canPayFromBalance(mockTripAccount)).toBe(true);
  expect(shortfallCents(mockTripAccount)).toBe(0);
  expect(paymentStatus(mockTripAccount)).toBe("pending");
  expect(primaryActionLabel(mockTripAccount)).toBe("Оплатить остаток");
});

test("если баланса не хватает, предлагаем пополнить", () => {
  expect(canPayFromBalance(mockInsufficientAccount)).toBe(false);
  expect(shortfallCents(mockInsufficientAccount)).toBe(2000);
  expect(paymentStatus(mockInsufficientAccount)).toBe("insufficient");
  expect(primaryActionLabel(mockInsufficientAccount)).toBe(
    "Пополнить и оплатить",
  );
});

test("оплаченный счёт не требует действий", () => {
  const paid = {
    ...mockTripAccount,
    paidCents: mockTripAccount.totalDueCents,
  };
  expect(remainingCents(paid)).toBe(0);
  expect(isPaid(paid)).toBe(true);
  expect(paymentStatus(paid)).toBe("paid");
  expect(primaryActionLabel(paid)).toBe("Оплачено");
});

test("суммы и даты форматируются по-русски", () => {
  expect(formatMoney(6000)).toBe("60 $");
  expect(formatMoney(346952).replace(/\u00A0/g, " ")).toBe("3 469,52 $");
  expect(formatDate("2026-12-14")).toBe("14.12.2026");
});
