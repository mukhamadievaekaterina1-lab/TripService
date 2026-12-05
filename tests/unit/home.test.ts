import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { HomeScreen } from "@/app/home-screen";
import type { ScreenState } from "@/lib/screen-state";

function render(state: ScreenState = "success"): string {
  return renderToStaticMarkup(
    createElement(HomeScreen, { state }),
  ).replace(/\u00A0/g, " ");
}

test("главная показывает ID-ключ, действия и остаток к оплате", () => {
  const html = render();

  expect(html).toContain("KEYIN");
  expect(html).toContain("Ваш ID Ключ");
  expect(html).toContain("Белоусова Екатерина, ID 220926");
  expect(html).toContain("Открыть номер");
  expect(html).toContain("Зайти в сеть");
  expect(html).toContain("Найти номер");
  expect(html).toContain("Счет поездки");
  expect(html).toContain("Hilton, номер 711");
  expect(html).toContain("60 $");
  expect(html).toContain("Оплатить остаток");
});

test("главная в загрузке показывает скелетон вместо данных", () => {
  const html = render("loading");

  expect(html).toContain("Загрузка данных");
  expect(html).not.toContain("Ваш ID Ключ");
  expect(html).not.toContain("Hilton, номер 711");
});

test("пустая главная предлагает открыть бронирование", () => {
  const html = render("empty");

  expect(html).toContain("Нет активной поездки");
  expect(html).toContain("Открыть бронирование");
  expect(html).toContain('href="/booking"');
});

test("ошибка на главной предлагает повторить загрузку", () => {
  const html = render("error");

  expect(html).toContain("Не удалось загрузить счёт");
  expect(html).toContain("Повторить");
  expect(html).toContain('href="/"');
});
