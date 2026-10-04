import { expect, type Page, test } from "@playwright/test";

const translateX = (page: Page) =>
  page
    .getByRole("region", { name: "What we stand for" })
    .locator('[class*="animate-[marquee"]')
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("marquee scrolls left in English", async ({ page }) => {
  await page.goto("/en");
  const start = await translateX(page);
  await page.waitForTimeout(1_000);
  expect(await translateX(page)).toBeLessThan(start);
});

test("marquee scrolls right in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const track = page
    .getByRole("region", { name: "ما نؤمن به" })
    .locator('[class*="animate-[marquee"]');
  const read = () =>
    track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const start = await read();
  await page.waitForTimeout(1_000);
  expect(await read()).toBeGreaterThan(start);
});

test("screen readers get each value once, not the repeats", async ({
  page,
}) => {
  await page.goto("/en");
  const region = page.getByRole("region", { name: "What we stand for" });
  await expect(region.getByRole("listitem")).toHaveCount(8);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stays still", async ({ page }) => {
    await page.goto("/en");
    const start = await translateX(page);
    await page.waitForTimeout(1_000);
    expect(await translateX(page)).toBe(start);
  });
});
