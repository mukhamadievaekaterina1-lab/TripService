import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AccountScreen } from "@/app/account/account-screen";
import { PayScreen } from "@/app/account/pay/pay-screen";
import { BookingScreen } from "@/app/booking/booking-screen";

function render(element: React.ReactElement): string {
  return renderToStaticMarkup(element).replace(/\u00A0/g, " ");
}

test("экран счёта поездки: карта, шесть действий и остаток", () => {
  const html = render(createElement(AccountScreen));

  expect(html).toContain("Счёт поездки");
  expect(html).toContain("KeyIn Trip Account");
  expect(html).toContain("4756 •••• •••• 9018");
  expect(html).toContain("3 469,52 $");
  expect(html).toContain("Оплата остатка");
  expect(html).toContain("Возврат средств");
  expect(html).toContain("Положить на счёт");
  expect(html).toContain("Оплатить услугу");
  expect(html).toContain("История операций");
  expect(html).toContain("QR код на оплату");
  expect(html).toContain("60 $");
  expect(html).toContain('href="/account/pay"');
});

test("экран оплаты остатка: сумма, срок и кнопка оплаты", () => {
  const html = render(createElement(PayScreen));

  expect(html).toContain("Оплата остатка");
  expect(html).toContain("60 $");
  expect(html).toContain("14.12.2026");
  expect(html).toContain("Hilton, номер 711");
  expect(html).toContain("Оплатить остаток");
  expect(html).toContain('href="/booking?paid=1"');
});

test("бронирование: отель, номер, администратор, штрих-код", () => {
  const html = render(createElement(BookingScreen, { paid: false }));

  expect(html).toContain("Hilton");
  expect(html).toContain("ул. Большая Морская 12");
  expect(html).toContain("711");
  expect(html).toContain("Рита");
  expect(html).toContain("4.8");
  expect(html).toContain("3 гостя (1 комната)");
  expect(html).toContain("Master Room");
  expect(html).toContain("14.12.2026 — 23.12.2026");
  expect(html).toContain("06158310-5427-471d-af1f-bd9029b");
  expect(html).toContain("К оплате 60 $");
});

test("после оплаты бронирование показывает отметку", () => {
  const html = render(createElement(BookingScreen, { paid: true }));

  expect(html).toContain("Оплачено · покажите штрих-код на стойке");
  expect(html).not.toContain("К оплате 60 $");
});
