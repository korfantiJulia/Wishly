import { expect, test } from "@playwright/test";
import { signIn, uniqueEmail } from "./helpers";

test("a user deletes their account and their lists", async ({ page }) => {
  await signIn(page, "Mira", uniqueEmail("delete"));
  await page.getByRole("link", { name: "New list" }).click();
  await page.getByLabel("Title").fill("To be deleted");
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "To be deleted" }),
  ).toBeVisible();
  const listUrl = page.url();
  expect(listUrl).toMatch(/\/lists\/(?!new)\w+$/);
  const shareUrl = await page.getByLabel("Share link").inputValue();

  await page.goto("/account");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL("/");

  // Signed out, and the list is gone for guests too.
  await page.goto(listUrl);
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/lists/new");
  await expect(page).toHaveURL(/\/login/);
  // The share page streams, so the status is already 200 when the list
  // turns out to be missing; the not-found page is what the guest sees.
  await page.goto(new URL(shareUrl).pathname);
  await expect(
    page.getByRole("heading", { name: "Nothing here" }),
  ).toBeVisible();
});
