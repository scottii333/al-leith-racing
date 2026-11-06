import { expect, test } from "@playwright/test";

test("on a phone the Featured Wins cards have no path or knight beside them", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(page.locator("[data-roadmap-solid]")).toHaveCount(0);
  await expect(page.locator("[data-achievements-marker]")).toHaveCount(0);
});

test("on a phone the Achievements page shows no floating facts beside the path", async ({
  page,
}) => {
  await page.goto("/en/achievements");
  await expect(page.locator("[data-trail-facts]").first()).toBeAttached();
  await expect(page.locator("[data-trail-facts]").first()).toBeHidden();
});
