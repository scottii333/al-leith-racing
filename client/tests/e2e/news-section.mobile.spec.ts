import { expect, test } from "@playwright/test";

test("the news section fits the phone screen", async ({ page }) => {
  await page.goto("/en");
  const news = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Latest news" }),
  });
  await news.scrollIntoViewIfNeeded();
  await expect(news.getByRole("heading", { level: 3 })).toHaveCount(4);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
