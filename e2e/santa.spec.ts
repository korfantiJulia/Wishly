import { type Page, expect, test } from "@playwright/test";
import { newVisitor, signIn, uniqueEmail } from "./helpers";

// Confirm dialogs ("Draw names now?") are accepted automatically.
const acceptDialogs = (page: Page) =>
  page.on("dialog", (dialog) => dialog.accept());

test("Secret Santa: invite, exclusions, draw, each sees only their pair", async ({
  page,
  browser,
}) => {
  acceptDialogs(page);

  // ── The organizer creates a game ───────────────────────────────────
  await signIn(page, "Olena", uniqueEmail("santa-org"));
  await page.goto("/santa");
  await page.getByRole("link", { name: "New game" }).click();
  await page.getByLabel("Game name").fill("Family New Year");
  await page.getByLabel("Budget").fill("500");
  await page.getByRole("button", { name: "Create game" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Family New Year" }),
  ).toBeVisible();
  await expect(page.getByText("Invite at least 2 more people")).toBeVisible();
  const inviteUrl = await page.getByLabel("Invite link").inputValue();
  expect(inviteUrl).toMatch(/\/santa\/join\/[\w-]+$/);

  // ── Two people join with the invite link ───────────────────────────
  const taras = await newVisitor(browser);
  const maria = await newVisitor(browser);
  for (const [guest, name] of [
    [taras, "Taras"],
    [maria, "Maria"],
  ] as const) {
    acceptDialogs(guest);
    await signIn(guest, name, uniqueEmail(`santa-${name}`));
  }

  // Taras has a wishlist and links it to the game.
  await taras.goto("/lists/new");
  await taras.getByLabel("Title").fill("Taras wishes");
  await taras.getByRole("button", { name: "Create list" }).click();
  await expect(
    taras.getByRole("heading", { level: 1, name: "Taras wishes" }),
  ).toBeVisible();

  for (const guest of [taras, maria]) {
    await guest.goto(inviteUrl);
    await expect(guest.getByText("Organized by Olena")).toBeVisible();
    await guest.getByRole("button", { name: "Join the game" }).click();
    await expect(
      guest.getByRole("heading", { level: 1, name: "Family New Year" }),
    ).toBeVisible();
  }
  await taras
    .getByLabel("Your wishlist for this game")
    .selectOption({ label: "Taras wishes" });
  await expect(taras.getByText("Saved.")).toBeVisible();

  // ── An exclusion that makes the draw impossible ────────────────────
  // With three people, if Olena and Taras can't draw each other, both
  // would have to give to Maria.
  await page.reload();
  await page.getByLabel("First person").selectOption({ label: "Olena" });
  await page.getByLabel("Second person").selectOption({ label: "Taras" });
  await page.getByRole("button", { name: "Add exclusion" }).click();
  await expect(
    page.getByText("Olena and Taras", { exact: true }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Draw names" }).click();
  await expect(
    page.getByText("These exclusions make a draw impossible."),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Remove exclusion Olena and Taras" })
    .click();
  await expect(page.getByText("Olena and Taras", { exact: true })).toHaveCount(
    0,
  );

  // ── The draw ────────────────────────────────────────────────────────
  await page.getByRole("button", { name: "Draw names" }).click();
  await expect(page.getByText("You're the Secret Santa for")).toBeVisible();

  const recipients: Record<string, string> = {};
  for (const [person, name] of [
    [page, "Olena"],
    [taras, "Taras"],
    [maria, "Maria"],
  ] as const) {
    await person.reload();
    const card = person
      .locator("section")
      .filter({ hasText: "You're the Secret Santa for" });
    // Exactly one assignment on each person's page, and not themselves.
    await expect(card).toHaveCount(1);
    const recipient = (await card.getByRole("heading").textContent())!.trim();
    expect(recipient).not.toBe(name);
    recipients[name] = recipient;
  }
  // Everyone receives exactly one gift.
  expect(Object.values(recipients).sort()).toEqual(["Maria", "Olena", "Taras"]);

  // Whoever drew Taras gets a link to his wishlist.
  const tarasSanta = Object.entries(recipients).find(
    ([, recipient]) => recipient === "Taras",
  )![0];
  const santaPage = { Olena: page, Taras: taras, Maria: maria }[tarasSanta]!;
  await expect(
    santaPage.getByRole("link", { name: "Open Taras's wishlist" }),
  ).toBeVisible();

  // The game is closed for newcomers.
  const late = await newVisitor(browser);
  await signIn(late, "Late", uniqueEmail("santa-late"));
  await late.goto(inviteUrl);
  await expect(
    late.getByText("The names have already been drawn"),
  ).toBeVisible();
});
