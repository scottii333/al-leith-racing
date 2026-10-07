import { expect, test } from "@playwright/test";

test("on a phone, tapping a report does not glide it to the middle, with no highlight", async ({
  page,
}) => {
  await page.goto("/en/news");
  // Wait for the opening starting gate to finish first.
  await expect(page.locator("#starting-gate")).toHaveCSS(
    "visibility",
    "hidden",
  );
  const vercors = page.locator("#report-vercors");
  // Just below the header, so being glided to the middle would show.
  await vercors.evaluate((el) =>
    window.scrollTo({
      top: el.getBoundingClientRect().top + scrollY - 120,
      behavior: "instant",
    }),
  );
  const scrolled = () => page.evaluate(() => scrollY);
  const before = await scrolled();
  await vercors.getByRole("heading", { level: 3 }).tap();
  await page.waitForTimeout(600);
  // Gliding the report to the middle would scroll the page down.
  expect(await scrolled()).toBeLessThanOrEqual(before);
  await expect(vercors).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(vercors.getByRole("img")).toBeVisible();
});
