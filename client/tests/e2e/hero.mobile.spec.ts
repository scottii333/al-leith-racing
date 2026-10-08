import { expect, test } from "@playwright/test";

test("loads the portrait image on phones", async ({ page }) => {
  await page.goto("/en");
  const img = page
    .getByRole("group", { name: "1 of 3", includeHidden: true })
    .locator("img");
  await expect
    .poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc), {
      timeout: 15_000,
    })
    .toContain("prix-de-l-abbaye-longchamp-2026-winners-circle-mobile");
});

test("every slide uses its portrait source on phones", async ({ page }) => {
  await page.goto("/en");
  const slides = [
    ["Racing", "prix-de-l-abbaye-longchamp-2026-winners-circle-mobile"],
    ["Training", "uae-president-cup-morocco-podium-mobile"],
    ["Champions", "abu-dhabi-trophy-presentation-night-mobile"],
  ] as const;
  for (const [n, [label, file]] of slides.entries()) {
    await page
      .getByRole("button", { name: `0${n + 1} ${label} — show slide` })
      .click();
    const img = page
      .getByRole("group", { name: `${n + 1} of 3`, includeHidden: true })
      .locator("img");
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc), {
        timeout: 20_000,
      })
      .toContain(file);
  }
});

test("hero copy and CTAs fit the phone screen", async ({ page }) => {
  await page.goto("/en");
  const viewportWidth = page.viewportSize()!.width;
  for (const name of ["View race calendar", "Our story"]) {
    const box = await page
      .getByRole("region", { name: "Featured" })
      .getByRole("link", { name })
      .boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewportWidth);
  }
});
