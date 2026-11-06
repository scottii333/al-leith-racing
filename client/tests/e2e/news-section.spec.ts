import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: /Latest news|آخر الأخبار/,
    }),
  });

test("shows the four latest race reports, newest first, from the confirmed wins", async ({
  page,
}) => {
  await page.goto("/en");
  const news = section(page);
  const headlines = news.getByRole("heading", { level: 3 });
  await expect(headlines).toHaveCount(4);
  await expect(headlines.first()).toHaveText(
    "Karama Al Leith wins at Marseille",
  );
  await expect(headlines.nth(1)).toHaveText("Spareo wins at Toulouse");
  await expect(headlines.nth(2)).toHaveText(
    "Miss Yechance wins at ParisLongchamp",
  );
  await expect(news.locator("time").first()).toHaveAttribute(
    "datetime",
    "2026-11-05",
  );
  await expect(news.getByText("5 November 2026")).toBeVisible();
  await expect(
    news.getByText(/Antonio Cintra on preparing|settles in/),
  ).toHaveCount(0);
});

test("the newest story shows its News photo, not the race photo", async ({
  page,
}) => {
  await page.goto("/en");
  const photo = section(page).getByRole("img", {
    name: /Karama Al Leith, number 5, .* led by a groom/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "karama-al-leith-marseille-parade",
  );
});

test("the View all news button opens the News page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  await section(page).getByRole("link", { name: "View all news" }).click();
  await expect(page).toHaveURL(/\/en\/news$/);
});

test("a story opens its report on the News page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en");
  const story = section(page).getByRole("link", {
    name: "Laith wins at Strasbourg",
  });
  await expect(story).toHaveCSS("cursor", "pointer");
  await story.click();
  await expect(page).toHaveURL(/\/en\/news#report-laithStrasbourg$/);
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const news = section(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "آخر الأخبار" }),
  ).toBeVisible();
  await expect(
    news.getByRole("link", { name: "عرض جميع الأخبار" }),
  ).toBeVisible();
  await expect(news.getByRole("heading", { level: 3 }).first()).toContainText(
    "Karama Al Leith",
  );
});

test("stories fade in as they scroll into view", async ({ page }) => {
  await page.goto("/en");
  const card = section(page).getByRole("heading", { level: 3 }).last();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("stories are shown right away", async ({ page }) => {
    await page.goto("/en");
    const wrapper = section(page).locator("[data-reveal]");
    await expect(wrapper).toHaveCount(0);
  });
});
