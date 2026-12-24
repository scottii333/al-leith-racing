import { expect, test } from "@playwright/test";

const QUICK_LINKS = [
  "About",
  "Team",
  "Leith Jumping",
  "Achievements",
  "Calendar",
  "News",
  "Contact Us",
];

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("shows quick links to every page", async ({ page }) => {
  const footer = page.getByRole("contentinfo");
  const nav = footer.getByRole("navigation", { name: "Quick Links" });

  for (const label of QUICK_LINKS) {
    await expect(nav.getByRole("link", { name: label })).toBeVisible();
  }

  await nav.getByRole("link", { name: "Calendar" }).click();
  await expect(page).toHaveURL(/\/en\/calendar$/);
});

test("logo links home", async ({ page }) => {
  await page.goto("/en/news");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Al Leith Racing — home" })
    .click();
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("shows the tagline and an auto-updating copyright year", async ({
  page,
}) => {
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByText("Thoroughbred racing stables, results, and news."),
  ).toBeVisible();
  await expect(
    footer.getByText(`© ${new Date().getFullYear()} Al Leith Racing.`),
  ).toBeVisible();
});

test("shows translated quick links in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const footer = page.getByRole("contentinfo");
  const nav = footer.getByRole("navigation", { name: "روابط سريعة" });
  await expect(nav.getByRole("link", { name: "من نحن" })).toBeVisible();
});

test("shows legal links to the policy pages", async ({ page }) => {
  const footer = page.getByRole("contentinfo");
  const nav = footer.getByRole("navigation", { name: "Legal" });

  await expect(
    nav.getByRole("link", { name: "Terms & Conditions" }),
  ).toHaveAttribute("href", "/en/terms");
  await expect(
    nav.getByRole("link", { name: "Privacy Policy" }),
  ).toHaveAttribute("href", "/en/privacy");
  await expect(
    nav.getByRole("link", { name: "Cookies Policy" }),
  ).toHaveAttribute("href", "/en/cookies");
  await expect(
    nav.getByRole("link", { name: "Delete your account" }),
  ).toHaveAttribute("href", "/en/delete-account");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await nav.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL(/\/en\/privacy$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Privacy Policy" }),
  ).toBeVisible();
});

test("links out to the real Instagram profile in a new tab", async ({
  page,
}) => {
  const instagram = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Instagram" });

  await expect(instagram).toHaveAttribute(
    "href",
    "https://www.instagram.com/alleithracing/",
  );
  await expect(instagram).toHaveAttribute("target", "_blank");
  await expect(instagram).toHaveAttribute("rel", /noopener/);
});

test("links out to TikTok and Facebook in new tabs", async ({ page }) => {
  const footer = page.getByRole("contentinfo");
  for (const [name, href] of [
    ["TikTok", "https://www.tiktok.com/@.al.laith.stables"],
    ["Facebook", "https://www.facebook.com/profile.php?id=61575973918382"],
  ]) {
    const link = footer.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
});
