import { expect, type Page, test } from "@playwright/test";

// Unlike every other spec, these start as a brand-new visitor who has not answered yet.
test.use({ storageState: { cookies: [], origins: [] } });

const banner = (page: Page) =>
  page.getByRole("dialog", { name: "Cookies and your privacy" });
const saved = (page: Page) =>
  page.evaluate(() => localStorage.getItem("alr-cookie-consent"));

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("asks a first-time visitor once the starting gate has finished", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(banner(page)).toBeHidden();
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await expect(banner(page).getByRole("button")).toHaveText([
    "Accept all",
    "Essential only",
    "Customize",
  ]);
  await expect(banner(page)).toContainText(
    "Optional cookies, such as analytics, stay off unless you allow them.",
  );
  await expect(
    banner(page).getByRole("link", { name: "Cookie policy" }),
  ).toHaveAttribute("href", "/en/cookies");
  // It never blocks the page: it is not a modal.
  await expect(banner(page)).toHaveAttribute("aria-modal", "false");
});

test("Accept all is remembered, and the banner doesn't return", async ({
  page,
}) => {
  await page.goto("/en");
  await banner(page).getByRole("button", { name: "Accept all" }).click();
  await expect(banner(page)).toBeHidden();
  expect(JSON.parse((await saved(page))!)).toEqual({
    analytics: true,
    version: 1,
  });
  await page.reload();
  await page.waitForTimeout(3_000);
  await expect(banner(page)).toHaveCount(0);
});

test("Essential only keeps optional cookies off", async ({ page }) => {
  await page.goto("/en");
  await banner(page).getByRole("button", { name: "Essential only" }).click();
  await expect(banner(page)).toBeHidden();
  expect(JSON.parse((await saved(page))!).analytics).toBe(false);
});

test("Customize shows the choices, and Save keeps the switch as set", async ({
  page,
}) => {
  await page.goto("/en");
  await banner(page).getByRole("button", { name: "Customize" }).click();
  await expect(banner(page).getByText("Always on")).toBeVisible();
  const analytics = banner(page).getByRole("switch", { name: "Analytics" });
  await expect(analytics).toHaveAttribute("aria-checked", "false");
  await analytics.click();
  await expect(analytics).toHaveAttribute("aria-checked", "true");
  await banner(page).getByRole("button", { name: "Save my choices" }).click();
  await expect(banner(page)).toBeHidden();
  expect(JSON.parse((await saved(page))!).analytics).toBe(true);
});

test("the footer's Cookie settings reopens it to change the choice, and Escape closes it", async ({
  page,
}) => {
  await page.goto("/en");
  await banner(page).getByRole("button", { name: "Accept all" }).click();
  await expect(banner(page)).toBeHidden();

  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Cookie settings" })
    .click();
  await expect(banner(page)).toBeVisible();
  const analytics = banner(page).getByRole("switch", { name: "Analytics" });
  await expect(analytics).toHaveAttribute("aria-checked", "true");
  await analytics.click();
  await banner(page).getByRole("button", { name: "Save my choices" }).click();
  expect(JSON.parse((await saved(page))!).analytics).toBe(false);

  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Cookie settings" })
    .click();
  await expect(banner(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(banner(page)).toBeHidden();
  expect(JSON.parse((await saved(page))!).analytics).toBe(false);
});

test("the first question can't be skipped with Escape", async ({ page }) => {
  await page.goto("/en");
  await expect(banner(page)).toBeVisible({ timeout: 6_000 });
  await page.keyboard.press("Escape");
  await expect(banner(page)).toBeVisible();
  expect(await saved(page)).toBeNull();
});

test("page links still work while the banner is showing", async ({ page }) => {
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
  await expect(arabic.getByRole("button", { name: "قبول الكل" })).toBeVisible();
  const box = (await arabic.boundingBox())!;
  // Mirrored: it sits on the right in Arabic.
  expect(box.x + box.width).toBeGreaterThan(page.viewportSize()!.width / 2);
});
