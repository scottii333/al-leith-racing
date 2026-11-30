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
    "Al Leith Warrior wins at Jebel Ali",
  );
  await expect(headlines.nth(1)).toHaveText("Ezz Al Leith wins at Southwell");
  await expect(headlines.nth(2)).toHaveText("Mossoul wins at Abu Dhabi");
  await expect(headlines.nth(3)).toHaveText("Majd Al Leith wins at Meydan");
  await expect(news.locator("time").first()).toHaveAttribute(
    "datetime",
    "2026-11-28",
  );
  await expect(news.getByText("28 November 2026")).toBeVisible();
  await expect(
    news.getByText(/Antonio Cintra on preparing|settles in/),
  ).toHaveCount(0);
});

test("a story with its own News photo shows it, not the race photo", async ({
  page,
}) => {
  await page.goto("/en");
  const photo = section(page).getByRole("img", {
    name: /Majd Al Leith, number 10, .* timing board/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "majd-al-leith-meydan-timing-board",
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
    name: "Ezz Al Leith wins at Southwell",
  });
  await expect(story).toHaveCSS("cursor", "pointer");
  await story.click();
  await expect(page).toHaveURL(/\/en\/news#report-ezz$/);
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
    "Al Leith Warrior",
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
