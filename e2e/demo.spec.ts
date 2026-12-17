import { expect, test } from "@playwright/test";

test("a visitor tries the demo without signing up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();

  await expect(page).toHaveURL("/lists");
  await expect(page.getByText("Demo", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Birthday in March/ }).click();
  await expect(
    page.getByRole("heading", { name: "Instant film camera" }),
  ).toBeVisible();

  // The Secret Santa game is already drawn: Alex gives a gift to Olena.
  await page.goto("/santa");
  await page.getByRole("link", { name: /Family New Year/ }).click();
  await expect(page.getByText("You're the Secret Santa for")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Olena" })).toBeVisible();
  await page.getByRole("link", { name: "Open Olena's wishlist" }).click();
  await expect(page.getByRole("heading", { name: "Perfume" })).toBeVisible();
});
