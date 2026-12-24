import { expect, type Page, test } from "@playwright/test";

const PAGES = [
  "",
  "about",
  "team",
  "leith-jumping",
  "achievements",
  "calendar",
  "news",
  "contact",
  "terms",
  "privacy",
  "cookies",
  "delete-account",
];

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

/** Scrolls well down the page, instantly. */
async function scrollDown(page: Page) {
  await page.evaluate(() =>
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: "instant",
    }),
  );
  await expect.poll(() => scrollY(page)).toBeGreaterThan(300);
}

const gatePhase = (page: Page) =>
  page.locator("#starting-gate").getAttribute("data-phase");

for (const slug of PAGES) {
  const path = slug ? `/en/${slug}` : "/";
  test(`on ${path}, pressing the link to this same page scrolls back to the top`, async ({
    page,
  }) => {
    await page.goto(path);
    await scrollDown(page);
    // The logo for the homepage; otherwise this page's own link (menu or footer).
    const link =
      slug === ""
        ? page.getByRole("banner").getByRole("link", { name: /home/i })
        : page
            .locator(`header a[href="${path}"], footer a[href="${path}"]`)
            .first();
    await link.click();
    await expect.poll(() => scrollY(page), { timeout: 5000 }).toBe(0);
    // Still the same page: no page change, and the opening animation doesn't play.
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    expect(await gatePhase(page)).toBeNull();
  });
}

test("the footer's link to the current page also scrolls to the top", async ({
  page,
}) => {
  await page.goto("/en/team");
  await scrollDown(page);
  await page
    .getByRole("contentinfo")
    .getByRole("navigation", { name: "Quick Links" })
    .getByRole("link", { name: "Team" })
    .click();
  await expect.poll(() => scrollY(page), { timeout: 5000 }).toBe(0);
});

test("a link to a spot on the same page still goes to that spot, not the top", async ({
  page,
}) => {
  await page.goto("/en/terms");
  await page
    .getByRole("navigation", { name: "On this page" })
    .getByRole("link", { name: /Changes to these terms/ })
    .click();
  await expect(page).toHaveURL(/#changes$/);
  await expect.poll(() => scrollY(page)).toBeGreaterThan(300);
});

test("on a page opened at a spot, pressing its link scrolls to the top and drops the spot from the address", async ({
  page,
}) => {
  await page.goto("/en/news#report-vercors");
  await expect.poll(() => scrollY(page)).toBeGreaterThan(300);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "News", exact: true })
    .click();
  await expect.poll(() => scrollY(page), { timeout: 5000 }).toBe(0);
  await expect(page).toHaveURL(/\/en\/news$/);
});

test("pressing a link to a different page still changes page", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  await scrollDown(page);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "About", exact: true })
    .click();
  await expect(page).toHaveURL(/\/en\/about$/);
});

test("works in Arabic too", async ({ page }) => {
  await page.goto("/ar/team");
  await scrollDown(page);
  await page.locator('header a[href="/ar/team"]').first().click();
  await expect.poll(() => scrollY(page), { timeout: 5000 }).toBe(0);
});

test("with reduced motion it goes to the top at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/about");
  await scrollDown(page);
  await page.locator('header a[href="/en/about"]').first().click();
  await expect.poll(() => scrollY(page), { timeout: 2000 }).toBe(0);
});
