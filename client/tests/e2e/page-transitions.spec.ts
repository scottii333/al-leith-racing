import { expect, test } from "@playwright/test";

// Only the logo (to the homepage) is a live link for now, so each test starts on
// another page and navigates home with it.
const goHome = async (page: import("@playwright/test").Page) => {
  await page.goto("/en/team");
  await page.getByRole("banner").getByRole("link", { name: "Al Leith Racing — home" }).click();
  await page.waitForURL(/\/en$/);
};

test("navigating to a new page runs a fade/rise entrance animation", async ({
  page,
}) => {
  await goHome(page);

  const animationName = await page
    .locator(".page-transition")
    .evaluate(
      (el) => (el.getAnimations()[0] as CSSAnimation | undefined)?.animationName,
    );

  expect(animationName).toBe("page-enter");
});

test("the header and footer do not replay the transition on navigation", async ({
  page,
}) => {
  await goHome(page);

  const headerAnimated = await page
    .getByRole("banner")
    .evaluate((el) => el.closest(".page-transition") !== null);
  const footerAnimated = await page
    .getByRole("contentinfo")
    .evaluate((el) => el.closest(".page-transition") !== null);

  expect(headerAnimated).toBe(false);
  expect(footerAnimated).toBe(false);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips the entrance animation entirely", async ({ page }) => {
    await goHome(page);

    const animationCount = await page
      .locator(".page-transition")
      .evaluate((el) => el.getAnimations().length);

    expect(animationCount).toBe(0);
  });
});

test("the very first page load doesn't fade in (the starting gate covers it)", async ({
  page,
}) => {
  await page.goto("/en/team");
  await expect(page.locator(".page-transition")).toHaveCount(0);
});
