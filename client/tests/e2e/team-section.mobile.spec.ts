import { expect, test } from "@playwright/test";

test("the team row scrolls sideways on a phone without widening the page", async ({
  page,
}) => {
  await page.goto("/en");
  const rail = page.getByRole("region", {
    name: "Team members — scroll sideways",
  });
  await rail.scrollIntoViewIfNeeded();

  const { width } = page.viewportSize()!;
  const cards = rail.getByRole("listitem");
  const box = (await cards.nth(1).boundingBox())!;
  expect(box.x).toBeLessThan(width); // the next card peeks in, hinting there is more
  expect(box.x + box.width).toBeGreaterThan(width); // ...and is cut off by the edge

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  await rail.evaluate((el) => el.scrollBy({ left: 400 }));
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(100);
  await expect(
    page.getByRole("button", { name: "Previous team members" }),
  ).toBeEnabled();
});
