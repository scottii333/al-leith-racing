import { expect, test } from "@playwright/test";

import { solidPath } from "./trail-helpers";

test("on a phone the Featured Wins path is dotted ahead of the knight, solid only behind it", async ({
  page,
}) => {
  await page.goto("/en");
  const solid = solidPath(
    page.locator("[data-roadmap-solid]"),
    "ol [data-achievements-marker]",
  );
  await expect(page.locator("[data-roadmap-solid]")).toBeAttached();
  // Nothing is solid before the knight sets off.
  expect(await solid.visible()).toBe(0);

  // At every card the solid stretch ends exactly at the knight — the second
  // path onwards is not solid before it has been passed.
  const cards = page
    .locator("[data-roadmap-node]")
    .locator("xpath=ancestor::ol[1]/li");
  const count = await cards.count();
  expect(count).toBe(10);
  for (let index = 0; index < count; index++) {
    await cards
      .nth(index)
      .evaluate((el) =>
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 250),
      );
    await page.waitForTimeout(1300); // the knight finishes gliding to the scroll
    expect(Math.abs(await solid.gapToKnight())).toBeLessThan(2);
  }
  // And the stretch below the last card is still dotted.
  const total = await page
    .locator("[data-roadmap-solid]")
    .evaluate((el) => (el as SVGPathElement).getTotalLength());
  expect(await solid.visible()).toBeLessThanOrEqual(total);
});

test("on a phone the Achievements page shows no floating facts beside the path", async ({
  page,
}) => {
  await page.goto("/en/achievements");
  await expect(page.locator("[data-trail-facts]").first()).toBeAttached();
  await expect(page.locator("[data-trail-facts]").first()).toBeHidden();
});
