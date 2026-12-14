import { expect, type Page, test } from "@playwright/test";

const wins = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: /Featured Wins|أبرز الانتصارات/,
    }),
  });

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("shows the heading, intro, and the three newest UAE wins, newest first, Al Laith first", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Featured Wins" }),
  ).toBeVisible();
  await expect(
    wins(page).getByText("The stable's newest wins in the UAE."),
  ).toBeVisible();

  const list = wins(page).getByRole("list");
  const cards = list.getByRole("listitem");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText("Al Laith");
  await expect(cards.nth(0)).toContainText(
    "UAE Breeders' Cup for Arabian Purebreds · Abu Dhabi",
  );
  await expect(cards.nth(1)).toContainText("ARN · Meydan");
  await expect(cards.nth(2)).toContainText("The Ghaf Tree Stakes · Jebel Ali");
  // Group wins abroad stay on the Achievements page only (owner's choice, 14 December 2026).
  await expect(wins(page).getByText("Miss Yechance")).toHaveCount(0);
  await expect(wins(page).getByText("Spareo")).toHaveCount(0);
  await expect(wins(page).getByText("Buraak")).toHaveCount(0);
});

test("each card shows the horse, race, venue, category, and date", async ({
  page,
}) => {
  await expect(wins(page).getByText("Al Leith Warrior")).toBeVisible();
  await expect(
    wins(page).getByText("The Ghaf Tree Stakes · Jebel Ali"),
  ).toBeVisible();
  await expect(wins(page).getByText("Maiden race · UAE").first()).toBeVisible();
  await expect(
    wins(page).locator("time", { hasText: "28 November 2026" }),
  ).toHaveAttribute("datetime", "2026-11-28");

  const laith = wins(page)
    .getByRole("listitem")
    .filter({ hasText: "Al Laith" });
  await expect(
    laith.getByText("UAE Breeders' Cup for Arabian Purebreds · Abu Dhabi"),
  ).toBeVisible();
  await expect(laith.getByText("Purebred Arabian · UAE")).toBeVisible();
  await expect(
    wins(page).locator("time", { hasText: "12 December 2026" }),
  ).toHaveAttribute("datetime", "2026-12-12");
});

test("the View all achievements button opens the Achievements page", async ({
  page,
}) => {
  await page.getByRole("link", { name: "View all achievements" }).click();
  await expect(page).toHaveURL(/\/en\/achievements$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Achievements" }),
  ).toBeVisible();
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  await expect(
    page.getByRole("heading", { level: 2, name: "أبرز الانتصارات" }),
  ).toBeVisible();
  await expect(wins(page).getByText("Al Laith")).toBeVisible();
  await expect(
    wins(page).getByText("خيل عربية أصيلة · الإمارات").first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "عرض جميع الإنجازات" }).click();
  await expect(page).toHaveURL(/\/ar\/achievements$/);
});

test("the heading sits above both columns while the big image stays pinned", async ({
  page,
}) => {
  const heading = page.getByRole("heading", {
    level: 2,
    name: "Featured Wins",
  });
  const wins = page.locator("section").filter({ has: heading });
  const image = wins.locator("img").filter({ visible: true }).first();
  const imageBox = await image.boundingBox();
  const headingBox = await heading.boundingBox();
  expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(
    (await wins.locator("ol").boundingBox())!.y,
  );
  expect(imageBox).not.toBeNull();

  await heading.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 700);
  await expect
    .poll(async () => (await image.boundingBox())!.y, { timeout: 10_000 })
    .toBeLessThan(200);
  const before = (await image.boundingBox())!.y;

  await page.mouse.wheel(0, 150);
  await expect
    .poll(async () => Math.abs((await image.boundingBox())!.y - before))
    .toBeLessThan(2);
});

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Featured Wins" }),
  });

test("the pinned image changes to match the win being read", async ({
  page,
}) => {
  const warrior = /Al Leith Warrior, number 1, and jockey Daniel Tudhope/;
  const winner =
    /Al Laith, a grey horse in a red hood, and jockey Connor Beasley/;
  await page
    .getByRole("heading", { level: 2, name: "Featured Wins" })
    .scrollIntoViewIfNeeded();
  await expect(section(page).getByRole("img", { name: winner })).toBeVisible();
  await expect(section(page).getByRole("img", { name: warrior })).toHaveCount(0);

  // Bring the Al Leith Warrior card to the middle of the screen at once (the site's smooth
  // scrolling can still be running on a busy machine, and the check would race it).
  await section(page)
    .getByText("The Ghaf Tree Stakes · Jebel Ali")
    .evaluate((el) =>
      window.scrollTo({
        top: el.getBoundingClientRect().top + scrollY - innerHeight / 2,
        behavior: "instant",
      }),
    );
  await expect(section(page).getByRole("img", { name: warrior })).toBeVisible();
  await expect(section(page).getByRole("img", { name: winner })).toHaveCount(0);
});

test("the path between wins winds side to side instead of running straight", async ({
  page,
}) => {
  const d = await section(page)
    .locator("svg path[stroke-dasharray]")
    .getAttribute("d");
  const xs = new Set(
    [...d!.matchAll(/[ML]([\d.]+) /g)].map((m) => Math.round(Number(m[1]))),
  );
  expect(xs.size).toBeGreaterThan(10);
});

const cardOpacity = (page: Page, name: string) =>
  wins(page)
    .getByRole("listitem")
    .filter({ hasText: name })
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test("wins fade in as they scroll into view instead of all showing at once", async ({
  page,
}) => {
  await expect
    .poll(() => cardOpacity(page, "The Ghaf Tree Stakes"), { timeout: 10_000 })
    .toBe(0);

  await wins(page)
    .getByText("The Ghaf Tree Stakes · Jebel Ali")
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect
    .poll(() => cardOpacity(page, "The Ghaf Tree Stakes"), { timeout: 10_000 })
    .toBe(1);
});

const markerTranslateY = (page: Page) =>
  page
    .locator("[data-achievements-marker]")
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);

test("the knight indicator moves down the roadmap as you scroll", async ({
  page,
}) => {
  await page
    .getByRole("heading", { level: 2, name: "Featured Wins" })
    .scrollIntoViewIfNeeded();
  const start = await markerTranslateY(page);

  await page.mouse.wheel(0, 500);
  await expect.poll(() => markerTranslateY(page)).toBeGreaterThan(start);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("wins are shown right away without fading", async ({ page }) => {
    await page.goto("/en");
    expect(await cardOpacity(page, "The Ghaf Tree Stakes")).toBe(1);
  });

  test("the knight indicator stays put", async ({ page }) => {
    await page.goto("/en");
    await page
      .getByRole("heading", { level: 2, name: "Featured Wins" })
      .scrollIntoViewIfNeeded();
    const start = await markerTranslateY(page);

    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(300);
    expect(await markerTranslateY(page)).toBe(start);
  });
});

test("the tall photo keeps each horse in view: Al Leith Warrior's, Al Leith Shadow's and Al Laith's photos are centred on the horse", async ({
  page,
}) => {
  const pinned = (name: RegExp) =>
    page
      .locator("section")
      .getByRole("img", { name, includeHidden: true })
      .first();
  await expect(
    pinned(/Al Leith Warrior, number 1, and jockey Daniel Tudhope/),
  ).toHaveCSS("object-position", "40% 50%");
  await expect(
    pinned(/Al Leith Shadow, number 1, and jockey Daniel Tudhope/),
  ).toHaveCSS("object-position", "68% 50%");
  await expect(
    pinned(/Al Laith, a grey horse in a red hood, and jockey Connor Beasley/),
  ).toHaveCSS("object-position", "53% 50%");
});
