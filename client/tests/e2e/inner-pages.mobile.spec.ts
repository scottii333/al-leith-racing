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

test("on a phone the Achievements path stays dotted until the knight passes it", async ({
  page,
}) => {
  await page.goto("/en/achievements");
  const solid = page.locator("ol > div > svg > path").last();
  const covered = () =>
    solid.evaluate((el) => {
      const path = el as SVGPathElement;
      return path.style.opacity === "0"
        ? 0
        : 1 - parseFloat(path.style.strokeDashoffset);
    });
  // Nothing is solid before the knight sets off.
  await expect(solid).toHaveCSS("opacity", "0");
  expect(await covered()).toBe(0);

  // Part way down, only the stretch behind the knight is solid.
  await page
    .locator("[data-trail-card]")
    .nth(2)
    .evaluate((el) =>
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 300),
    );
  await expect.poll(covered).toBeGreaterThan(0.05);
  expect(await covered()).toBeLessThan(0.7);
});
