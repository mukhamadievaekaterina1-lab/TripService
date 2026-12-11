import { test, expect } from "@playwright/test";

test("публичные экраны открываются без входа", async ({ page }) => {
  for (const path of ["/", "/account", "/account/pay", "/booking"]) {
    const response = await page.goto(path);
    expect(response?.status(), `GET ${path}`).toBe(200);
  }

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hilton, номер 711" }),
  ).toBeVisible();
});

test("серверный маршрут доступен без ключей", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  expect(await response.json()).toMatchObject({ ok: true, layer: "server" });
});
