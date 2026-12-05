import { expect, test } from "vitest";
import { barcodeBars } from "@/lib/trip-account/barcode";
import { mockTripAccount } from "@/lib/trip-account/mock";

test("один и тот же код даёт одинаковый штрих-код", () => {
  expect(barcodeBars(mockTripAccount.barcode)).toEqual(
    barcodeBars(mockTripAccount.barcode),
  );
});

test("разные коды дают разные штрих-коды", () => {
  expect(barcodeBars("06158310-5427-471d-af1f-bd9029b")).not.toEqual(
    barcodeBars("06158310-5427-471d-af1f-bd9029c"),
  );
});

test("ширина каждой полосы в допустимых границах", () => {
  for (const width of barcodeBars(mockTripAccount.barcode)) {
    expect(width).toBeGreaterThanOrEqual(1);
    expect(width).toBeLessThanOrEqual(3);
  }
});
