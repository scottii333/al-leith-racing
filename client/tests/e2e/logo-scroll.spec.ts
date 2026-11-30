import { expect, test } from "@playwright/test";

test("clicking the logo on the homepage scrolls back to the top", async ({
  page,
}) => {
  await page.goto("/en");
  await page.mouse.wheel(0, 2500);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(1000);
  await page.getByRole("banner").getByRole("link", { name: /home/i }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("the footer logo also scrolls to the top on the homepage", async ({
  page,
}) => {
  await page.goto("/en");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: /home/i })
    .scrollIntoViewIfNeeded();
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: /home/i })
    .click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test("on another page the logo still navigates home", async ({ page }) => {
  await page.goto("/en/about");
  await page.getByRole("banner").getByRole("link", { name: /home/i }).click();
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("clicking the logo in Arabic scrolls to the top too", async ({ page }) => {
  await page.goto("/ar");
  await page.mouse.wheel(0, 2500);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(1000);
  await page.getByRole("banner").getByRole("link").first().click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});
