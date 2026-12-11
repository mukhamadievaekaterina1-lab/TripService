import { test, expect } from "@playwright/test";

test("без входа /payments перенаправляет на /login", async ({ page }) => {
  await page.goto("/payments");

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Счёт поездки" })).toBeVisible();
});
