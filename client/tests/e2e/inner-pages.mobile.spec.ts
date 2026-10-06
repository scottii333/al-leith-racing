import { expect, test } from "@playwright/test";

for (const path of [
  "/en/about",
  "/ar/about",
  "/en/team",
  "/ar/team",
  "/en/achievements",
  "/ar/achievements",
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
