import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AccountScreen } from "@/app/account/account-screen";
import { PayScreen } from "@/app/account/pay/pay-screen";
import { BookingScreen } from "@/app/booking/booking-screen";
import { AssistantPanel } from "@/components/assistant-panel";

function render(element: React.ReactElement): string {
  return renderToStaticMarkup(element).replace(/\u00A0/g, " ");
}

test("счёт: загрузка, пустота и ошибка вместо данных", () => {
  const loading = render(createElement(AccountScreen, { state: "loading" }));
  expect(loading).toContain("Загрузка данных");
  expect(loading).not.toContain("KeyIn Trip Account");

  const empty = render(createElement(AccountScreen, { state: "empty" }));
  expect(empty).toContain("Счёт поездки пуст");
  expect(empty).toContain("Открыть бронирование");
  expect(empty).toContain('href="/booking"');

  const error = render(createElement(AccountScreen, { state: "error" }));
  expect(error).toContain("Не удалось загрузить счёт");
  expect(error).toContain("Повторить");
  expect(error).toContain('href="/account"');
});

test("оплата: ошибка и успех отправки формы", () => {
  const error = render(createElement(PayScreen, { state: "error" }));
  expect(error).toContain("Платёж не прошёл");
  expect(error).toContain("Пополнить счёт");
  expect(error).toContain('href="/account"');
  expect(error).not.toContain("Оплатить остаток");

  const success = render(createElement(PayScreen, { state: "success" }));
  expect(success).toContain("Оплата прошла");
  expect(success).toContain("Открыть бронирование");
  expect(success).toContain('href="/booking?paid=1"');
});

test("бронирование: загрузка, пустота и ошибка вместо данных", () => {
  const loading = render(createElement(BookingScreen, { state: "loading" }));
  expect(loading).toContain("Загрузка данных");
  expect(loading).not.toContain("Your Booking");

  const empty = render(createElement(BookingScreen, { state: "empty" }));
  expect(empty).toContain("Бронирование не найдено");
  expect(empty).toContain("Вернуться на главную");
  expect(empty).toContain('href="/"');

  const error = render(createElement(BookingScreen, { state: "error" }));
  expect(error).toContain("Не удалось загрузить бронирование");
  expect(error).toContain("Повторить");
  expect(error).toContain('href="/booking"');
});

test("ошибка бронирования после оплаты возвращает на оплаченный адрес", () => {
  const html = render(
    createElement(BookingScreen, { state: "error", paid: true }),
  );

  expect(html).toContain('href="/booking?paid=1"');
});

test("помощник: ожидание, ошибка и таймаут показываются без запроса к модели", () => {
  const loading = render(createElement(AssistantPanel, { preview: "loading" }));
  expect(loading).toContain("Спрашиваем…");
  expect(loading).toContain("Помощник готовит ответ…");
  expect(loading).toMatch(/<button[^>]*disabled/);

  const error = render(createElement(AssistantPanel, { preview: "error" }));
  expect(error).toContain('role="alert"');
  expect(error).toContain("Помощник не смог ответить. Попробуйте ещё раз.");

  const timeout = render(createElement(AssistantPanel, { preview: "timeout" }));
  expect(timeout).toContain('role="alert"');
  expect(timeout).toContain("Сервис модели не ответил вовремя");

  const normal = render(createElement(AssistantPanel));
  expect(normal).toContain("Спросить");
  expect(normal).not.toContain('role="alert"');
  expect(normal).not.toContain("Помощник готовит ответ…");
});
