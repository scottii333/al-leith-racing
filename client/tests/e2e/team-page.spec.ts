import { expect, type Page, test } from "@playwright/test";

const stable = (page: Page, name: string) =>
  page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { level: 3, name }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/team");
});

test("has one h1 and groups the team by country", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "The team" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Libya",
    "United Arab Emirates",
    "United Kingdom",
    "France",
    "Talk to the stable",
  ]);
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(14);
});

test("Libya comes first: Leith Stable, with 1 stable and 50+ horses", async ({
  page,
}) => {
  const libya = page.locator("#country-libya");
  await expect(libya.getByRole("heading", { level: 2 })).toHaveText("Libya");
  await expect(libya).toContainText("1 stable, 50+ horses");
  await expect(libya).toContainText("Leith Stable");
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("each trainer has a short note, then the horses they train underneath", async ({
  page,
}) => {
  const burke = stable(page, "Karl Burke");
  await expect(burke.getByText("Trainer · UK")).toBeVisible();
  await expect(burke.getByText(/Prix de l'Abbaye de Longchamp/)).toBeVisible();
  await expect(burke.getByText("4 horses", { exact: true })).toBeVisible();
  await expect(burke.locator("tbody tr")).toHaveText([
    /Ezz Al Leith/,
    /Shoumokh Al Leith/,
    /Zaeer Al Leith/,
    /Miss Yechance/,
  ]);
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("a shared stable shows both trainers above one list of horses", async ({
  page,
}) => {
  const shared = stable(page, "Antonio Cintra");
  await expect(
    shared.getByRole("heading", { level: 3, name: "Julio Olascoaga" }),
  ).toBeVisible();
  await expect(shared.getByText("15 horses", { exact: true })).toBeVisible();
  await expect(shared.locator("tbody tr")).toHaveCount(15);
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("lists all 53 horses and a portrait for everyone who has one", async ({
  page,
}) => {
  await expect(page.locator("main article tbody tr")).toHaveCount(53);
  // Real portraits only; the one person without a photo shows initials and the crest.
  await expect(page.locator('main article img:not([alt=""])')).toHaveCount(13);
  await expect(page.locator("main")).not.toContainText(/coming soon/i);
});

test("the country navigation stays pinned and follows the scroll", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Jump to a country" });
  await expect(
    nav.getByRole("link", { name: /United Arab Emirates/ }),
  ).toHaveAttribute("aria-current", "true");
  await nav.getByRole("link", { name: /France/ }).click();
  await expect(page).toHaveURL(/#country-france$/);
  await expect(nav.getByRole("link", { name: /France/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(nav).toBeInViewport();
});

test("the pinned portrait stays a sharp, moderate size and follows the stable being read", async ({
  page,
}) => {
  const frame = page.locator(".sticky .aspect-square").first();
  const box = (await frame.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(300);
  expect(box.width).toBeLessThanOrEqual(360);

  // Centre the card so it is the one being read, whatever its height.
  await stable(page, "Doug Watson").evaluate((el) =>
    el.scrollIntoView({ block: "center" }),
  );
  await page.mouse.wheel(0, 1);
  await expect(page.getByText(/02 of 13/)).toBeVisible();
  await expect(stable(page, "Doug Watson")).toHaveClass(
    /(^|\s)border-accent(\s|$)/,
  );
});

test("a marquee scrolls every horse's name", async ({ page }) => {
  const marquee = page.getByRole("region", { name: "Al Leith Racing horses" });
  await expect(marquee.getByText("Miss Yechance").first()).toBeAttached();
  await expect(marquee.getByText("Al Laith").first()).toBeAttached();
});

test("a link to a person lands on their entry", async ({ page }) => {
  await page.goto("/en/team#watson");
  await expect(page.locator("#watson")).toBeInViewport();
  await expect(page.locator("#watson")).toContainText("Doug Watson");
});

test("describes the team to search engines with each person", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/The Al Leith Racing team/);
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  const people = graph[0].mainEntity.itemListElement.map(
    (entry: { item: { name: string } }) => entry.item.name,
  );
  expect(people).toHaveLength(14);
  expect(people).toContain("Tahnon Helal Alalawi");
  expect(people).toContain("Gianluca Bietolini");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/team");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "الفريق" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 3, name: "كارل بيرك" }),
  ).toBeVisible();
});

test("ends with the Talk to the stable block, which opens the contact page", async ({
  page,
}) => {
  // Without the fade-in, the button is not still moving when it is clicked.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeAttached();
  await page.getByRole("link", { name: "Contact the stable" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("each stable's horses are a table with a heading row", async ({
  page,
}) => {
  const table = stable(page, "Karl Burke").getByRole("table");
  await expect(table.getByRole("columnheader")).toHaveText(["No.", "Horse"]);
  await expect(table.getByRole("row").nth(1)).toContainText("01");
  await expect(table.getByRole("row").nth(1)).toContainText("Ezz Al Leith");
});

const cardOpacity = (page: Page, name: string) =>
  stable(page, name)
    .locator("xpath=..")
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test("stable cards fade in as they scroll into view", async ({ page }) => {
  await expect
    .poll(() => cardOpacity(page, "Gianluca Bietolini"), { timeout: 10_000 })
    .toBe(0);
  await stable(page, "Gianluca Bietolini").scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 300);
  await expect
    .poll(() => cardOpacity(page, "Gianluca Bietolini"), { timeout: 10_000 })
    .toBe(1);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("stable cards are shown straight away", async ({ page }) => {
    await page.goto("/en/team");
    expect(await cardOpacity(page, "Gianluca Bietolini")).toBe(1);
  });
});

test("country options change background on hover", async ({ page }) => {
  const france = page
    .getByRole("navigation", { name: "Jump to a country" })
    .getByRole("link", { name: /France/ });
  const before = await france.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await france.hover();
  await expect
    .poll(() => france.evaluate((el) => getComputedStyle(el).backgroundColor))
    .not.toBe(before);
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("table rows turn old-money white on hover, with navy text", async ({
  page,
}) => {
  // Without the card's fade-in, the row stays put under the pointer.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const row = stable(page, "Karl Burke").locator("tbody tr").first();
  await row.scrollIntoViewIfNeeded();
  await row.hover();
  await expect(row).toHaveCSS("background-color", "rgb(253, 251, 246)");
  await expect(row.locator("td").nth(1)).toHaveCSS("color", "rgb(11, 24, 48)");
});
