import { expect, type Page } from "@playwright/test";

export interface Credentials {
  email: string;
  password: string;
}

function readCredentials(prefix: string): Credentials {
  return {
    email: process.env[`${prefix}_EMAIL`] ?? "",
    password: process.env[`${prefix}_PASSWORD`] ?? "",
  };
}

export const tourist = readCredentials("E2E_TOURIST");
export const tourist2 = readCredentials("E2E_TOURIST2");
export const admin = readCredentials("E2E_ADMIN");

export function isComplete(credentials: Credentials): boolean {
  return Boolean(credentials.email && credentials.password);
}

export async function login(page: Page, credentials: Credentials) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Пароль").fill(credentials.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(/\/payments$/);
}

// «60 $», «3 469,52 $», «0,01 $» → копейки. Пробелы (в том числе неразрывные)
// в русской локали разделяют тысячи, запятая — десятичный разделитель.
export function moneyToCents(value: string): number {
  const normalized = value
    .replace(/\u00a0/g, " ")
    .replace(/\u202f/g, " ")
    .replace(/\s/g, "")
    .replace(",", ".");

  const amount = Number(normalized);
  if (!Number.isFinite(amount)) {
    throw new Error(`Не удалось разобрать сумму: ${JSON.stringify(value)}`);
  }
  return Math.round(amount * 100);
}

export async function readRemainingCents(page: Page): Promise<number> {
  const summary = page.getByText(/Остаток к оплате:/).first();
  await expect(summary).toBeVisible();
  const text = (await summary.innerText()).replace(/\u00a0/g, " ");
  const match = /Остаток к оплате:\s*([^$]+)\$/.exec(text);
  if (!match) {
    throw new Error(`Не нашли остаток в строке: ${JSON.stringify(text)}`);
  }
  return moneyToCents(match[1]);
}

export function uniqueComment(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export async function createPendingPayment(
  page: Page,
  amount: string,
  comment: string,
) {
  await page.goto("/payments/new");
  await page.getByLabel("Сумма, $").fill(amount);
  await page.getByLabel("Комментарий").fill(comment);
  await page.getByRole("button", { name: "Создать платёж" }).click();
  await expect(page.getByRole("status")).toContainText("Платёж создан");
}

export async function deletePendingPayment(page: Page, comment: string) {
  const card = page.locator("article").filter({ hasText: comment });
  await expect(card).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await card.getByRole("button", { name: "Удалить" }).click();
  await expect(page.getByRole("status")).toContainText("Платёж удалён");
  await expect(page.locator("article").filter({ hasText: comment })).toHaveCount(0);
}
