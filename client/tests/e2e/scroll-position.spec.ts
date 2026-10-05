import { expect, test } from "@playwright/test";

test("a page opened from deep in another page opens at the top instantly, not smooth-scrolling up from where you were", async ({
  page,
}) => {
  await page.goto("/en");
  await page.evaluate(() => window.scrollTo({ top: 1e6, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);

  await page.getByRole("combobox", { name: "Language" }).click();
  await page.getByRole("option", { name: /العربية|Arabic|ar/i }).first().click();
  await page.waitForURL(/\/ar$/);

  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(
    await page.evaluate(() => document.documentElement.dataset.scrollBehavior),
  ).toBe("smooth");
});

test("going back to the homepage from another page starts at the hero", async ({
  page,
}) => {
  await page.goto("/en/team");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Al Leith Racing" })
    .click();
  await page.waitForURL(/\/en$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
