import { expect, test } from "@playwright/test";

test("the bare address is the English homepage", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("Arabic renders right-to-left with translated metadata", async ({
  page,
}) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page).toHaveTitle(
    "Al Leith Racing: إسطبلات سباق الخيل الأصيلة المملوكة لليبيين",
  );
});

test("hreflang alternates are absolute and point at the same page", async ({
  page,
}) => {
  await page.goto("/en/about");
  const href = (lang: string) =>
    page
      .locator(`head link[rel="alternate"][hreflang="${lang}"]`)
      .getAttribute("href");
  expect(await href("en")).toMatch(/^https?:\/\/[^/]+\/en\/about$/);
  expect(await href("ar")).toMatch(/^https?:\/\/[^/]+\/ar\/about$/);
  expect(await href("x-default")).toMatch(/^https?:\/\/[^/]+\/en\/about$/);
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https?:\/\/[^/]+\/en\/about$/,
  );
});

test("nav pages have per-locale titles", async ({ page }) => {
  await page.goto("/en/contact");
  await expect(page).toHaveTitle("Contact Us | Al Leith Racing");
  await page.goto("/ar/contact");
  await expect(page).toHaveTitle("اتصل بنا | Al Leith Racing");
});
