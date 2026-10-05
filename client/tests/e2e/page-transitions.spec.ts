import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("navigating to a new page runs a fade/rise entrance animation", async ({
  page,
}) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Team" }).click();
  await page.waitForURL(/\/en\/team$/);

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
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "News" }).click();
  await page.waitForURL(/\/en\/news$/);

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
    await page.goto("/en");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Calendar" }).click();
    await page.waitForURL(/\/en\/calendar$/);

    const animationCount = await page
      .locator(".page-transition")
      .evaluate((el) => el.getAnimations().length);

    expect(animationCount).toBe(0);
  });
});
