import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: /Latest news|آخر الأخبار/ }),
  });

test("shows a featured story and three smaller ones, newest first", async ({ page }) => {
  await page.goto("/en");
  const news = section(page);
  await expect(news.getByRole("heading", { level: 3 })).toHaveCount(4);
  await expect(news.getByRole("heading", { level: 3 }).first()).toContainText(
    "Miss Yechance wins the Prix de l'Abbaye",
  );
  await expect(news.locator("time").first()).toHaveAttribute("datetime", "2026-10-04");
  await expect(news.getByText("4 October 2026")).toBeVisible();
  await expect(news.getByText("Sample stories")).toHaveCount(0);
});

test("the View all news button shows the coming-soon message", async ({ page }) => {
  await page.goto("/en");
  await section(page).getByRole("link", { name: "View all news" }).click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  await expect(page).toHaveURL(/\/en$/);
});

test("clicking a story shows a coming-soon toast and stays on the page", async ({ page }) => {
  await page.goto("/en");
  const url = page.url();
  const story = section(page).getByRole("button", { name: /Vercors takes/ });
  await expect(story).toHaveCSS("cursor", "pointer");
  await story.click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  expect(page.url()).toBe(url);
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const news = section(page);
  await expect(page.getByRole("heading", { level: 2, name: "آخر الأخبار" })).toBeVisible();
  await expect(news.getByRole("link", { name: "عرض جميع الأخبار" })).toBeVisible();
  await expect(news.getByRole("heading", { level: 3 }).first()).toContainText("ميس يشانس");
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
