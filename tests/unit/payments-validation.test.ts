import { expect, test } from "vitest";
import { validatePaymentInput } from "@/lib/payments/validation";

test("сумма с копейками переводится в центы", () => {
  const result = validatePaymentInput({ amount: "60,50", comment: "" });
  expect(result.fieldErrors).toEqual({});
  expect(result.amountCents).toBe(6050);
});

test("пустая сумма и ноль не проходят проверку формы", () => {
  expect(validatePaymentInput({ amount: " ", comment: "" }).fieldErrors.amount)
    .toBe("Укажите сумму");
  expect(validatePaymentInput({ amount: "0", comment: "" }).fieldErrors.amount)
    .toBe("Сумма должна быть больше нуля");
});

test("нечисловая сумма и лишние знаки после запятой отклоняются", () => {
  expect(
    validatePaymentInput({ amount: "шестьдесят", comment: "" }).fieldErrors
      .amount,
  ).toBeDefined();
  expect(
    validatePaymentInput({ amount: "60.123", comment: "" }).fieldErrors.amount,
  ).toBeDefined();
});

test("слишком длинный комментарий не проходит проверку", () => {
  const result = validatePaymentInput({ amount: "10", comment: "а".repeat(201) });
  expect(result.fieldErrors.comment).toBe("Комментарий длиннее 200 символов");
});
