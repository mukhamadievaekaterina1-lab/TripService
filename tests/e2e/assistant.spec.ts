import { test, expect } from "@playwright/test";
import { isComplete, login, tourist } from "./helpers";

test.skip(
  !isComplete(tourist),
  "Задайте E2E_TOURIST_* в .env.local, чтобы запускать сценарные тесты",
);

test("помощник получает вопрос и показывает ответ по счёту", async ({
  page,
}) => {
  let asked = "";

  await page.route("**/api/assistant", async (route) => {
    const body = route.request().postDataJSON() as { question?: string };
    asked = body.question ?? "";

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        answer: "Остаток к оплате — 60 $, срок — 14.12.2026.",
      }),
    });
  });

  await login(page, tourist);

  await page
    .getByLabel("Вопрос по счёту")
    .fill("Сколько осталось оплатить?");
  await page.getByRole("button", { name: "Спросить" }).click();

  await expect(page.getByRole("status")).toContainText("60 $");
  expect(asked).toBe("Сколько осталось оплатить?");
});

test("помощник показывает ошибку, если сервер не настроен", async ({ page }) => {
  await page.route("**/api/assistant", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Помощник не настроен." }),
    });
  });

  await login(page, tourist);

  await page.getByLabel("Вопрос по счёту").fill("Сколько осталось оплатить?");
  await page.getByRole("button", { name: "Спросить" }).click();

  await expect(page.locator("p[role='alert']")).toContainText("не настроен");
});
