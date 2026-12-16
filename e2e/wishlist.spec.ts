import { expect, test } from "@playwright/test";
import { newVisitor, signIn, uniqueEmail } from "./helpers";

test("anonymous visitors are sent to the login page", async ({ page }) => {
  await page.goto("/lists/new");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Flists%2Fnew/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("owner creates a list, a guest secretly reserves a gift", async ({
  page,
  browser,
}) => {
  // ── Owner creates a list with one gift ──────────────────────────────
  await signIn(page, "Olena", uniqueEmail("owner"));

  await page.getByRole("link", { name: "+ New list" }).click();
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(page.getByText("Give your list a name")).toBeVisible();

  await page.getByLabel("Title").fill("День народження");
  await page.getByRole("button", { name: "Create list" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "День народження" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "+ Add gift" }).click();
  await page.getByLabel("Gift").fill("Film camera");
  await page.getByLabel("Price").fill("4500");
  await page.getByRole("button", { name: "Add gift" }).click();
  await expect(page.getByText("Film camera")).toBeVisible();

  const shareUrl = await page.getByLabel("Share link").inputValue();
  expect(shareUrl).toMatch(/\/s\/[\w-]+$/);

  // ── A guest without an account reserves it ──────────────────────────
  const guest = await newVisitor(browser);
  await guest.goto(shareUrl);
  await expect(
    guest.getByText("Olena's wishlist", { exact: true }),
  ).toBeVisible();

  await guest.getByRole("button", { name: "Reserve Film camera" }).click();
  await guest.getByLabel("Your name").fill("Taras");
  await guest.getByRole("button", { name: "Reserve", exact: true }).click();
  await expect(guest.getByText("Reserved by you (Taras)")).toBeVisible();
  // Wait for the Server Action to finish before reloading.
  await expect(
    guest.getByRole("button", { name: "Cancel reservation" }),
  ).toBeEnabled();

  await guest.reload();
  await expect(guest.getByText("Reserved by you (Taras)")).toBeVisible();

  // ── Another guest sees it's taken, but not by whom ──────────────────
  const otherGuest = await newVisitor(browser);
  await otherGuest.goto(shareUrl);
  await expect(
    otherGuest.getByText("Already reserved by someone"),
  ).toBeVisible();
  await expect(otherGuest.getByText("Taras")).toHaveCount(0);

  // ── The owner sees no trace of the reservation, even in the HTML ────
  const response = await page.goto(shareUrl);
  await expect(
    page.getByText("Reservations are hidden from you"),
  ).toBeVisible();
  const html = await response!.text();
  expect(html).not.toContain("Taras");
  expect(html).not.toContain("Already reserved");
  await expect(page.getByRole("button", { name: /Reserve/ })).toHaveCount(0);
});

test("only one of two simultaneous reservations wins", async ({
  page,
  browser,
}) => {
  await signIn(page, "Owner", uniqueEmail("race-owner"));
  await page.getByRole("link", { name: "+ New list" }).click();
  await page.getByLabel("Title").fill("Race");
  await page.getByRole("button", { name: "Create list" }).click();
  await page.getByRole("link", { name: "+ Add gift" }).click();
  await page.getByLabel("Gift").fill("Rare vinyl");
  await page.getByRole("button", { name: "Add gift" }).click();
  // Wait for the redirect back to the list: a hidden (Activity) copy of the
  // list page already contains the share link before the gift is saved.
  await expect(page.getByRole("heading", { name: "Rare vinyl" })).toBeVisible();
  const shareUrl = await page.getByLabel("Share link").inputValue();

  const guests = [await newVisitor(browser), await newVisitor(browser)];
  for (const [index, guest] of guests.entries()) {
    await guest.goto(shareUrl);
    await guest.getByRole("button", { name: "Reserve Rare vinyl" }).click();
    await guest.getByLabel("Your name").fill(`Guest ${index + 1}`);
  }

  // Click "Reserve" in both browsers at the same moment.
  await Promise.all(
    guests.map((guest) =>
      guest.getByRole("button", { name: "Reserve", exact: true }).click(),
    ),
  );

  // Both guests first see the optimistic "Reserved by you". Wait for the
  // server's final answer: the winner gets an enabled "Cancel" button,
  // the loser an error message and the "already reserved" state.
  const outcome = async (guest: (typeof guests)[number]) => {
    // Counting never waits, unlike isEnabled() on an element that the
    // server response is about to remove.
    const enabledCancel = guest.getByRole("button", {
      name: "Cancel reservation",
      disabled: false,
    });
    const lost = guest.getByText("Someone has just reserved this gift.");
    const taken = guest.getByText("Already reserved by someone");
    let result = "pending";
    await expect
      .poll(async () => {
        if ((await lost.count()) && (await taken.count())) result = "lost";
        else if (await enabledCancel.count()) result = "won";
        return result;
      })
      .not.toBe("pending");
    return result;
  };

  const results = await Promise.all(guests.map(outcome));
  expect(results.sort()).toEqual(["lost", "won"]);
});
