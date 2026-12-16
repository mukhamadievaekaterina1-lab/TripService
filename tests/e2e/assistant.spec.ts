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

test("помощник показывает состояния по адресу без вызова модели", async ({
  page,
}) => {
  let requests = 0;

  await page.route("**/api/assistant", async (route) => {
    requests += 1;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: "Запрос не должен уходить." }),
    });
  });

  await login(page, tourist);

  await page.goto("/payments?llm=loading");
  await expect(
    page.getByRole("button", { name: "Спрашиваем…" }),
  ).toBeDisabled();
  await expect(page.getByRole("status")).toContainText(
    "Помощник готовит ответ",
  );

  await page.goto("/payments?llm=error");
  await expect(page.locator("p[role='alert']")).toContainText(
    "Помощник не смог ответить",
  );

  await page.goto("/payments?llm=timeout");
  await expect(page.locator("p[role='alert']")).toContainText(
    "не ответил вовремя",
  );

  expect(requests).toBe(0);
});
