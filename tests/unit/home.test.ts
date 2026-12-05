import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import Home from "@/app/page";

test("главная показывает ID-ключ, действия и остаток к оплате", () => {
  const html = renderToStaticMarkup(createElement(Home));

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
