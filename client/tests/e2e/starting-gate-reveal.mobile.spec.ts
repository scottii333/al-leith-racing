import { expect, test } from "@playwright/test";

const GATE = "#starting-gate";

test("covers the full mobile viewport with no horizontal overflow", async ({
  page,
}) => {
  await page.goto("/en");
  await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (!root) return;
    for (const el of [root, ...root.querySelectorAll("*")]) {
      for (const anim of el.getAnimations()) {
        anim.pause();
        anim.currentTime = 300;
      }
    }
  }, GATE);

  const gate = page.locator(GATE);
  const box = await gate.boundingBox();
  const viewport = page.viewportSize();
  expect(box?.width).toBe(viewport?.width);
  expect(box?.height).toBe(viewport?.height);

  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(scrollWidth).toBeLessThanOrEqual(viewport?.width ?? 0);
});

test("disappears and leaves the mobile menu usable", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden", {
    timeout: 2_000,
  });

  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("link", { name: "Calendar" })).toBeVisible();
});
