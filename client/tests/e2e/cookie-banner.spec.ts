import { expect, type Page, test } from "@playwright/test";

// Unlike every other spec, these start as a brand-new visitor who has not closed the notice.
test.use({ storageState: { cookies: [], origins: [] } });

const banner = (page: Page) =>
  page.getByRole("dialog", { name: "Cookies and your privacy" });
const ok = (page: Page) => banner(page).getByRole("button", { name: "OK" });
const saved = (page: Page) =>
  page.evaluate(() => localStorage.getItem("alr-cookie-consent"));
const reopen = (page: Page) =>
  page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Cookie notice" })
    .click();

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("tells a first-time visitor once the starting gate has finished", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(banner(page)).toBeHidden();
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await expect(banner(page)).toContainText(
    "We use no analytics, advertising or tracking cookies.",
  );
  await expect(
    banner(page).getByRole("link", { name: "Cookie policy" }),
  ).toHaveAttribute("href", "/en/cookies");
  // It never blocks the page: it is not a modal.
  await expect(banner(page)).toHaveAttribute("aria-modal", "false");
});

test("offers nothing to accept or refuse, only OK", async ({ page }) => {
  await page.goto("/en");
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await expect(banner(page).getByRole("button")).toHaveText(["OK"]);
  await expect(banner(page).getByRole("switch")).toHaveCount(0);
  await expect(banner(page)).not.toContainText(/accept|allow/i);
});

test("OK is remembered, and the notice doesn't return", async ({ page }) => {
  await page.goto("/en");
  await ok(page).click();
  await expect(banner(page)).toBeHidden();
  expect(await saved(page)).toBe("closed");
  await page.reload();
  await page.waitForTimeout(3_000);
  await expect(banner(page)).toHaveCount(0);
});

test("a visitor who answered the old banner doesn't see it again", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "alr-cookie-consent",
      JSON.stringify({ analytics: true, version: 1 }),
    ),
  );
  await page.goto("/en");
  await page.waitForTimeout(3_000);
  await expect(banner(page)).toHaveCount(0);
});

test("the footer's Cookie notice shows it again, and Escape closes it", async ({
  page,
}) => {
  await page.goto("/en");
  await ok(page).click();
  await expect(banner(page)).toBeHidden();

  await reopen(page);
  await expect(banner(page)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(banner(page)).toBeHidden();
});

test("works with the keyboard alone", async ({ page }) => {
  await page.goto("/en");
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await ok(page).focus();
  await page.keyboard.press("Enter");
  await expect(banner(page)).toBeHidden();
  expect(await saved(page)).toBe("closed");
});

test("Escape used elsewhere on the page doesn't dismiss it unread", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await page.keyboard.press("Escape");
  await expect(banner(page)).toBeVisible();
  expect(await saved(page)).toBeNull();
});

test("page links still work while the notice is showing", async ({ page }) => {
  await page.goto("/en");
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Team" })
    .click();
  await expect(page).toHaveURL(/\/en\/team$/);
  await expect(banner(page)).toBeVisible();
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar");
  const arabic = page.getByRole("dialog", {
    name: "ملفات تعريف الارتباط وخصوصيتك",
  });
  await expect(arabic).toBeVisible({ timeout: 6_000 });
  await expect(arabic.getByRole("button")).toHaveText(["حسنًا"]);
  const box = (await arabic.boundingBox())!;
  // Mirrored: it sits on the right in Arabic.
  expect(box.x + box.width).toBeGreaterThan(page.viewportSize()!.width / 2);
});
