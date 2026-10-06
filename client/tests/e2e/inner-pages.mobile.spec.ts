import { expect, test } from "@playwright/test";

for (const path of ["/en/about", "/ar/about", "/en/team", "/ar/team", "/en/achievements", "/ar/achievements"]) {
  test(`the page fits the phone screen (${path})`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}
