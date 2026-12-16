import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { uniqueEmail } from "./helpers";

// A saved page with Amazon's markup, served at a fake shop address: the
// bookmarklet runs on it exactly as it would on the real shop.
const SHOP_URL = "https://shop.test/dp/B0TEST";
const SHOP_HTML = readFileSync(
  join(
    __dirname,
    "../src/lib/link-preview/__tests__/fixtures/amazon-like.html",
  ),
  "utf8",
);

test("the Add to Wishly button fills in a gift from a shop page", async ({
  page,
}) => {
  // ── The button from /bookmarklet, as the user drags it ──────────────
  await page.goto("/bookmarklet");
  const button = page.getByRole("link", { name: "Add to Wishly" });
  await expect(button).toHaveAttribute("href", /^javascript:/);
  const href = (await button.getAttribute("href"))!;
  const code = decodeURIComponent(href.slice("javascript:".length));

  // ── Pressed on a product page (signed out) ──────────────────────────
  await page.route("https://shop.test/**", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: SHOP_HTML,
    }),
  );
  await page.goto(SHOP_URL);
  const target = await page.evaluate((source) => {
    let opened = "";
    window.open = (url) => {
      opened = String(url);
      return window; // Anything truthy: "the new tab opened".
    };
    // Same as pressing the bookmark: run its code on this page.
    (0, eval)(source);
    return opened;
  }, code);
  expect(target).toMatch(/\/add#/);

  await page.goto(target);
  // The data waits in the tab while the user signs in.
  await page.getByRole("link", { name: "Sign in" }).last().click();
  await page.getByLabel("Name").fill("Olena");
  await page.getByLabel("Email").fill(uniqueEmail("bookmarklet"));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/add");

  // ── A new user has no lists: create one right here ──────────────────
  await page.getByRole("button", { name: "Create list" }).click();

  await expect(page.getByLabel("Gift")).toHaveValue("Wooden Train Set 42");
  await expect(page.getByLabel("Price")).toHaveValue("219");
  await expect(page.getByLabel("Currency")).toHaveValue("PLN");
  await expect(page.getByLabel("Image URL")).toHaveValue(
    "https://m.media-amazon.com/images/I/train._SL1500_.jpg",
  );
  await expect(page.getByLabel("Link to the shop")).toHaveValue(SHOP_URL);

  await page.getByRole("button", { name: "Add gift" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "My wishlist" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Wooden Train Set 42" }),
  ).toBeVisible();
});
