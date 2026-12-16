import { type Browser, type Page, expect } from "@playwright/test";

/** Unique per test, so parallel tests never share data. */
export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@e2e.test`;
}

export async function signIn(page: Page, name: string, email: string) {
  await page.goto("/login");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/lists");
}

/** A fresh browser context = a different person with their own cookies. */
export async function newVisitor(browser: Browser) {
  const context = await browser.newContext();
  return context.newPage();
}

/**
 * With Cache Components, pages you navigated away from stay in the DOM
 * (hidden by React <Activity>). Scope locators to the visible <main>.
 */
export function visible(page: Page) {
  return page.locator("main").filter({ visible: true });
}
