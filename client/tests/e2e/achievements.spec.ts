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

test("shows the heading, intro, and the ten big wins, newest first, Majd Al Leith first", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Featured Wins" }),
  ).toBeVisible();
  await expect(
    wins(page).getByText(
      "A season of wins, from Dubai to Paris and Casablanca.",
    ),
  ).toBeVisible();

  const list = wins(page).getByRole("list");
  const cards = list.getByRole("listitem");
  await expect(cards).toHaveCount(10);
  await expect(cards.nth(0)).toContainText("Majd Al Leith");
  await expect(cards.nth(0)).toContainText("Azizi Riviera · Meydan");
  await expect(cards.nth(1)).toContainText("Prix du Clos Guiot · Marseille");
  await expect(cards.nth(2)).toContainText("Prix Mushrae · Toulouse");
  await expect(cards.nth(3)).toContainText(
    "Prix de l'Abbaye de Longchamp · ParisLongchamp",
  );
  await expect(cards.nth(4)).toContainText(
    "Prix Alsace Lait (Prix du Rhin) · Strasbourg",
  );
  await expect(cards.nth(5)).toContainText(
    "Dubai International Airport World Trophy · Newbury",
  );
  await expect(cards.nth(6)).toContainText(
    "UAE President Cup · Casablanca-Anfa",
  );
  await expect(cards.nth(7)).toContainText("Al Leith Thunder");
  await expect(cards.nth(8)).toContainText("Vercors");
  await expect(cards.nth(9)).toContainText("Al Laith");
});

test("each card shows the horse, race, venue, category, and date", async ({
  page,
}) => {
  await expect(wins(page).getByText("Vercors")).toBeVisible();
  await expect(
    wins(page).getByText("Emaar Velocity Handicap · Meydan"),
  ).toBeVisible();
  await expect(wins(page).getByText("Handicap · UAE")).toBeVisible();
  await expect(
    wins(page).locator("time", { hasText: "6 March 2026" }),
  ).toHaveAttribute("datetime", "2026-03-06");

  const abbaye = wins(page)
    .getByRole("listitem")
    .filter({ hasText: "Prix de l'Abbaye" });
  await expect(abbaye.getByText("Miss Yechance")).toBeVisible();
  await expect(
    abbaye.getByText("Prix de l'Abbaye de Longchamp · ParisLongchamp"),
  ).toBeVisible();
  await expect(wins(page).getByText("Group 1 · France")).toBeVisible();
  await expect(
    wins(page).locator("time", { hasText: "4 October 2026" }),
  ).toHaveAttribute("datetime", "2026-10-04");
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
  await expect(wins(page).getByText("Al Leith Thunder")).toBeVisible();
  await expect(wins(page).getByText("كأس المبتدئين · الإمارات")).toBeVisible();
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
  const vercors = /Vercors and jockey Silvestre De Sousa/;
  const winner = /Majd Al Leith, number 10, and jockey Daniel Tudhope/;
  await page
    .getByRole("heading", { level: 2, name: "Featured Wins" })
    .scrollIntoViewIfNeeded();
  await expect(section(page).getByRole("img", { name: winner })).toBeVisible();
  await expect(section(page).getByRole("img", { name: vercors })).toHaveCount(
    0,
  );

  // Bring the Vercors card to the middle of the screen at once (the site's smooth
  // scrolling can still be running on a busy machine, and the check would race it).
  await section(page)
    .getByText("Emaar Velocity Handicap · Meydan")
    .evaluate((el) =>
      window.scrollTo({
        top: el.getBoundingClientRect().top + scrollY - innerHeight / 2,
        behavior: "instant",
      }),
    );
  await expect(section(page).getByRole("img", { name: vercors })).toBeVisible();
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
    .poll(() => cardOpacity(page, "UAE Breeders' Cup"), { timeout: 10_000 })
    .toBe(0);

  await wins(page)
    .getByText("UAE Breeders' Cup for Arabian Purebreds · Abu Dhabi")
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect
    .poll(() => cardOpacity(page, "UAE Breeders' Cup"), { timeout: 10_000 })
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
    expect(await cardOpacity(page, "UAE Breeders' Cup")).toBe(1);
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

test("the tall photo keeps each horse in view: Al Laith's, Buraak's, Spareo's, Karama Al Leith's and Majd Al Leith's photos are centred on the horse", async ({
  page,
}) => {
  const pinned = (name: RegExp) =>
    page
      .locator("section")
      .getByRole("img", { name, includeHidden: true })
      .first();
  await expect(
    pinned(/Al Laith and jockey Richard Mullen, in blue, racing past/),
  ).toHaveCSS("object-position", "45% 50%");
  await expect(pinned(/Buraak and jockey Mohcine Lafram/)).toHaveCSS(
    "object-position",
    "60% 50%",
  );
  await expect(pinned(/Spareo and jockey Guillaume Guedj-Gay/)).toHaveCSS(
    "object-position",
    "25% 50%",
  );
  await expect(
    pinned(/Karama Al Leith and jockey Antonio Orani, in blue/),
  ).toHaveCSS("object-position", "60% 50%");
  await expect(
    pinned(/Majd Al Leith, number 10, and jockey Daniel Tudhope/),
  ).toHaveCSS("object-position", "90% 50%");
});
