import { test, expect } from "@playwright/test";
import {
  admin,
  createPendingPayment,
  deletePendingPayment,
  isComplete,
  login,
  readRemainingCents,
  tourist,
  tourist2,
  uniqueComment,
} from "./helpers";

const scenarioReady = isComplete(tourist) && isComplete(admin);
test.skip(
  !scenarioReady,
  "Задайте E2E_TOURIST_* и E2E_ADMIN_* в .env.local, чтобы запускать сценарные тесты",
);

test("турист входит и видит остаток по счёту", async ({ page }) => {
  await login(page, tourist);

  await expect(page.getByText(/Вы вошли как/)).toBeVisible();
  await expect(page.getByText(/Турист ·/)).toBeVisible();
  await expect(page.getByText(/Остаток к оплате:/)).toBeVisible();
});

test("неверный пароль не пускает в /payments", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(tourist.email);
  await page.getByLabel("Пароль").fill("not-the-password");
  await page.getByRole("button", { name: "Войти" }).click();

  await expect(page.locator("p[role='alert']")).toContainText(
    "Неверный email или пароль",
  );
  await expect(page).toHaveURL(/\/login$/);
});

test("сумма проверяется в браузере до отправки", async ({ page }) => {
  await login(page, tourist);
  await page.goto("/payments/new");

  await page.getByLabel("Сумма, $").fill("0");
  await page.getByRole("button", { name: "Создать платёж" }).click();
  await expect(page.locator("p[role='alert']")).toContainText(
    "Сумма должна быть больше нуля",
  );
  await expect(page).toHaveURL(/\/payments\/new$/);

  await page.getByLabel("Сумма, $").fill("abc");
  await page.getByRole("button", { name: "Создать платёж" }).click();
  await expect(page.locator("p[role='alert']")).toContainText(
    "Сумма — положительное число",
  );
  await expect(page).toHaveURL(/\/payments\/new$/);
});

test("турист создаёт, правит и удаляет ожидающий платёж", async ({ page }) => {
  await login(page, tourist);
  const remaining = await readRemainingCents(page);
  test.skip(remaining < 100, "Остаток меньше 1 $ — создавать нечего");

  const comment = uniqueComment("e2e-crud");
  await createPendingPayment(page, "1.00", comment);

  const card = page.locator("article").filter({ hasText: comment });
  await expect(card).toBeVisible();
  await expect(card.getByText("Ожидает")).toBeVisible();
  await expect(card).toContainText("1 $");

  await card.getByRole("link", { name: "Изменить" }).click();
  await expect(page).toHaveURL(/\/payments\/.+\/edit$/);
  await page.getByLabel("Сумма, $").fill("2.00");
  await page.getByRole("button", { name: "Сохранить" }).click();
  await expect(page.getByRole("status")).toContainText("Изменения сохранены");

  const updated = page.locator("article").filter({ hasText: comment });
  await expect(updated).toContainText("2 $");

  await deletePendingPayment(page, comment);
});

test("сумма больше остатка отклоняется сервером", async ({ page }) => {
  await login(page, tourist);
  const remaining = await readRemainingCents(page);
  test.skip(remaining <= 0, "Остаток уже оплачен — проверять нечего");

  const tooMuch = ((remaining + 100) / 100).toFixed(2);
  await page.goto("/payments/new");
  await page.getByLabel("Сумма, $").fill(tooMuch);
  await page.getByRole("button", { name: "Создать платёж" }).click();

  await expect(page.locator("p[role='alert']")).toContainText(
    "Сумма больше остатка",
  );
  await expect(page).toHaveURL(/\/payments\/new$/);
});

test("админ подтверждает платёж, остаток уменьшается", async ({ browser }) => {
  const touristContext = await browser.newContext();
  const adminContext = await browser.newContext();
  const touristPage = await touristContext.newPage();
  await login(touristPage, tourist);
  const before = await readRemainingCents(touristPage);
  test.skip(before < 1, "Остаток уже оплачен — подтверждать нечего");

  const comment = uniqueComment("e2e-confirm");
  await createPendingPayment(touristPage, "0.01", comment);

  const adminPage = await adminContext.newPage();
  await login(adminPage, admin);
  const card = adminPage.locator("article").filter({ hasText: comment });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Подтвердить оплату" }).click();
  await expect(adminPage.getByRole("status")).toContainText(
    "Платёж отмечен оплаченным",
  );
  await expect(
    adminPage.locator("article").filter({ hasText: comment }).getByText("Оплачено"),
  ).toBeVisible();

  await touristPage.reload();
  const after = await readRemainingCents(touristPage);
  expect(after).toBe(before - 1);

  await touristContext.close();
  await adminContext.close();
});

test("администратор не создаёт платежи", async ({ page }) => {
  await login(page, admin);

  await expect(page.getByRole("link", { name: "Новый платёж" })).toHaveCount(0);
  await page.goto("/payments/new");
  await expect(page).toHaveURL(/\/payments$/);
});

test("турист не открывает платёж другого гостя", async ({ page }) => {
  test.skip(!isComplete(tourist2), "Нужны E2E_TOURIST2_* в .env.local");

  await login(page, tourist);
  const remaining = await readRemainingCents(page);
  test.skip(remaining < 1, "Остаток уже оплачен — проверять нечего");

  const comment = uniqueComment("e2e-isolation");
  await createPendingPayment(page, "0.01", comment);
  const href = await page
    .locator("article")
    .filter({ hasText: comment })
    .getByRole("link", { name: "Изменить" })
    .getAttribute("href");
  expect(href).toBeTruthy();

  try {
    await page.getByRole("button", { name: "Выйти" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await login(page, tourist2);
    await page.goto(href!);
    await expect(
      page.getByRole("heading", { name: "Платёж не найден" }),
    ).toBeVisible();
  } finally {
    await page.goto("/payments");
    if (!page.url().includes("/login")) {
      await page.getByRole("button", { name: "Выйти" }).click();
      await expect(page).toHaveURL(/\/login$/);
    }
    await login(page, tourist);
    await deletePendingPayment(page, comment);
  }
});
