import { expect, test } from "@playwright/test";

const PAGES = [
  "",
  "/about",
  "/team",
  "/leith-jumping",
  "/achievements",
  "/calendar",
  "/news",
  "/contact",
  "/terms",
  "/privacy",
  "/cookies",
  "/delete-account",
];

// Words that would mean unfinished or made-up content reached a visitor.
const PLACEHOLDER =
  /coming soon|check back soon|\bsample\b|lorem ipsum|\btodo\b|\bplaceholder\b|تابعونا قريبًا/i;

for (const locale of ["en", "ar"]) {
  for (const path of PAGES) {
    test(`/${locale}${path} has no placeholder text`, async ({ page }) => {
      await page.goto(`/${locale}${path}`);
      const text = await page.locator("body").innerText();
      expect(text).not.toMatch(PLACEHOLDER);
      // Image descriptions too.
      const alts = await page
        .locator("img[alt]")
        .evaluateAll((imgs) => imgs.map((img) => img.getAttribute("alt")));
      for (const alt of alts) expect(alt).not.toMatch(PLACEHOLDER);
    });
  }
}
