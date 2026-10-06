import { expect, test } from "@playwright/test";

for (const path of [
  "/en/about",
  "/ar/about",
  "/en/team",
  "/ar/team",
  "/en/achievements",
  "/ar/achievements",
  "/en/calendar",
  "/ar/calendar",
  "/en/news",
  "/ar/news",
]) {
  test(`the page fits the phone screen (${path})`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}

test("on a phone the Team page's country bar stays pinned while you scroll", async ({
  page,
}) => {
  await page.goto("/en/team");
  const bar = page.getByRole("navigation", { name: "Jump to a country" });
  await page
    .getByRole("heading", { level: 3, name: "Doug Watson" })
    .scrollIntoViewIfNeeded();
  await expect(bar).toBeInViewport();
  await bar.getByRole("link", { name: /France/ }).click();
  await expect(page).toHaveURL(/#country-france$/);
  await expect(bar.getByRole("link", { name: /France/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("on a phone the Achievements path switches sides between cards", async ({
  page,
}) => {
  await page.goto("/en/achievements");
  const cards = page.locator("[data-trail-card]");
  const edges = await cards.evaluateAll((els) =>
    els.slice(0, 3).map((el) => {
      const box = el.getBoundingClientRect();
      return { left: Math.round(box.left), right: Math.round(box.right) };
    }),
  );
  // The first card leaves room for the path on one side, the next on the other.
  expect(edges[0].left).toBeGreaterThan(edges[1].left);
  expect(edges[1].right).toBeLessThan(edges[0].right);
  expect(edges[2]).toEqual(edges[0]);
});
