import { expect, test } from "@playwright/test";

// includeHidden: inactive slides are aria-hidden, and the tests need to look
// at them too (without it a slide only "exists" once it becomes active, which
// made these tests race the 4.5s autoplay).
const slide = (page: import("@playwright/test").Page, n: number) =>
  page.getByRole("group", { name: `${n} of 3`, includeHidden: true });

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("has a single stable h1 and the first slide active", async ({ page }) => {
  // Stop the clock so a slow load can't race the 4.5s autoplay and move past
  // the first slide before the checks run.
  await page.clock.install();
  await page.goto("/en");
  // Read the page's own time (not this machine's), or a busy run can already be past it.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Al Leith Racing · Libyan-owned Thoroughbred Stables",
  );
  await expect(slide(page, 1)).toHaveAttribute("aria-hidden", "false");
  const hero = page.getByRole("region", { name: "Featured" });
  await expect(hero.getByText("UAE", { exact: true })).toBeVisible();
  await expect(hero.getByText("United Kingdom")).toBeVisible();
  await expect(hero.getByText("France", { exact: true })).toBeVisible();
  await expect(page.getByText("Bred to race. Built to win.")).toBeVisible();
  await expect(
    page.getByText(
      "Thoroughbreds conditioned for speed, stamina, and the big days that define a season.",
    ),
  ).toBeVisible();
});

test("the countries start with Libya, before the UAE, each with its flag", async ({
  page,
}) => {
  const hero = page.getByRole("region", { name: "Featured" });
  // The labels are shown in capitals, so compare without case.
  const text = (await hero.innerText()).toUpperCase();
  const order = ["LIBYA", "UAE", "UNITED KINGDOM", "FRANCE"].map((name) =>
    text.indexOf(name),
  );
  expect(order.every((at) => at >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  // One flag per country.
  await expect(hero.locator("span > svg")).toHaveCount(4);
});

test("loads the landscape image on wide screens", async ({ page }) => {
  const img = slide(page, 1).locator("img");
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc), {
      timeout: 15_000,
    })
    .toMatch(/prix-de-l-abbaye-longchamp-2026-winners-circle\.[^/]*\.jpg/);
  expect(
    await img.evaluate((el: HTMLImageElement) => el.currentSrc),
  ).not.toContain("-mobile");
});

test("serves hero images as AVIF", async ({ page }) => {
  const response = page.waitForResponse(
    (res) =>
      res.url().includes("/_next/image") &&
      res.url().includes("prix-de-l-abbaye-longchamp-2026-winners-circle"),
  );
  await page.reload();
  expect((await response).headers()["content-type"]).toBe("image/avif");
});

test("defers hidden slide images until they are next up", async ({ page }) => {
  // Stop the clock so a slow load can't race the 4.5s autoplay and move past
  // the first slide before the checks run.
  await page.clock.install();
  await page.goto("/en");
  // Read the page's own time (not this machine's), or a busy run can already be past it.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  const champion = slide(page, 3).locator("img");
  await expect(slide(page, 1).locator("img")).toHaveCount(1);
  await expect(slide(page, 2).locator("img")).toHaveCount(1);
  await expect(champion).toHaveCount(0);

  await page.getByRole("button", { name: "03 Champions — show slide" }).click();
  await expect(champion).toHaveCount(1);
  await expect
    .poll(
      () =>
        champion.evaluate(
          (el: HTMLImageElement) => el.complete && el.naturalWidth,
        ),
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);
});

test("auto-advances through the slides", async ({ page }) => {
  await expect(slide(page, 2)).toHaveAttribute("aria-hidden", "true");
  // One slide lasts 4.5s; the extra room covers a busy test machine.
  await expect(slide(page, 2)).toHaveAttribute("aria-hidden", "false", {
    timeout: 12_000,
  });
  await expect(page.getByText("Patience, craft, and care.")).toBeVisible();
});

test("indicators jump to a specific slide", async ({ page }) => {
  await page.getByRole("button", { name: "03 Champions — show slide" }).click();
  await expect(slide(page, 3)).toHaveAttribute("aria-hidden", "false");
  await expect(page.getByText("Where the work pays off.")).toBeVisible();
});

test("the country badge (with flags) stays fixed while the per-slide text changes", async ({
  page,
}) => {
  const hero = page.getByRole("region", { name: "Featured" });
  const uae = hero.getByText("UAE", { exact: true });
  await expect(uae).toBeVisible();
  await expect(hero.getByText("United Kingdom")).toBeVisible();
  await expect(hero.getByText("France", { exact: true })).toBeVisible();
  await expect(page.getByText("Bred to race. Built to win.")).toBeVisible();

  await page.getByRole("button", { name: "02 Training — show slide" }).click();
  await expect(slide(page, 2)).toHaveAttribute("aria-hidden", "false");
  await expect(uae).toBeVisible();
  await expect(page.getByText("Patience, craft, and care.")).toBeVisible();

  await page.getByRole("button", { name: "03 Champions — show slide" }).click();
  await expect(slide(page, 3)).toHaveAttribute("aria-hidden", "false");
  await expect(uae).toBeVisible();
  await expect(page.getByText("Where the work pays off.")).toBeVisible();
});

test("the race calendar call to action opens the Calendar page", async ({
  page,
}) => {
  await page
    .getByRole("region", { name: "Featured" })
    .getByRole("link", { name: "View race calendar" })
    .click();
  await expect(page).toHaveURL(/\/en\/calendar$/);
});

test("the first button is Our story and opens the About page", async ({
  page,
}) => {
  // The homepage's first link points at About, not the calendar, so search
  // engines read the homepage (not the Calendar page) as the main answer for
  // the name. See docs/seo-and-metadata.md.
  const links = page
    .getByRole("region", { name: "Featured" })
    .getByRole("link");
  await expect(links.first()).toHaveAccessibleName("Our story");
  await links.first().click();
  await expect(page).toHaveURL(/\/en\/about$/);
});

test("the homepage title starts with the name", async ({ page }) => {
  await expect(page).toHaveTitle(
    "Al Leith Racing: Libyan-owned Thoroughbred Racing Stables",
  );
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("does not auto-advance", async ({ page }) => {
    await page.goto("/en");
    await page.waitForTimeout(5_500);
    await expect(slide(page, 1)).toHaveAttribute("aria-hidden", "false");
  });
});
