import { test, expect } from "@playwright/test";
import {
  admin,
  createPendingPayment,
  isComplete,
  login,
  readRemainingCents,
  tourist,
  uniqueComment,
} from "./helpers";

// Регрессия бага из docs/bugs.md: форма редактирования, открытая до подтверждения
// платежа, после подтверждения должна получить ошибку, а не ложный «успех».
test.skip(
  !isComplete(tourist) || !isComplete(admin),
  "Задайте E2E_TOURIST_* и E2E_ADMIN_* в .env.local",
);

test("устаревшая форма редактирования не показывает ложный успех", async ({
  browser,
}) => {
  const touristContext = await browser.newContext();
  const adminContext = await browser.newContext();
  const touristPage = await touristContext.newPage();
  const adminPage = await adminContext.newPage();

  await login(touristPage, tourist);
  const remaining = await readRemainingCents(touristPage);
  test.skip(remaining < 1, "Остаток уже оплачен — подтверждать нечего");

  const comment = uniqueComment("e2e-stale");
  await createPendingPayment(touristPage, "0.01", comment);

  const card = touristPage.locator("article").filter({ hasText: comment });
  await card.getByRole("link", { name: "Изменить" }).click();
  await expect(touristPage).toHaveURL(/\/payments\/.+\/edit$/);

  await login(adminPage, admin);
  const adminCard = adminPage.locator("article").filter({ hasText: comment });
  await expect(adminCard).toBeVisible();
  await adminCard.getByRole("button", { name: "Подтвердить оплату" }).click();
  await expect(adminPage.getByRole("status")).toContainText(
    "Платёж отмечен оплаченным",
  );

  await touristPage.getByLabel("Сумма, $").fill("0.02");
  await touristPage.getByRole("button", { name: "Сохранить" }).click();

  await expect(touristPage.locator("p[role='alert']")).toContainText(
    "уже обработан",
  );
  await expect(touristPage.getByRole("status")).toHaveCount(0);

  await touristContext.close();
  await adminContext.close();
});
