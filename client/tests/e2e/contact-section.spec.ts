import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: /Talk to the stable|تحدّث إلى الإسطبل/,
    }),
  });

test("shows the heading, WhatsApp and Instagram, and the visit card", async ({
  page,
}) => {
  await page.goto("/en");
  const contact = section(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeVisible();
  await expect(contact.getByText("+971 55 734 7459")).toBeVisible();
  await expect(contact.getByText("@alleithracing")).toBeVisible();
  await expect(
    contact.getByRole("heading", { level: 3, name: "Visit the stables" }),
  ).toBeVisible();
  await expect(contact.getByText("Sample")).toHaveCount(0);
});

test("the WhatsApp card opens the themed dialog, never a browser alert", async ({
  page,
}) => {
  await page.goto("/en");
  let alerted = false;
  page.on("dialog", () => (alerted = true));
  const card = section(page).getByRole("button", { name: /WhatsApp/ });
  await expect(card).toHaveCSS("cursor", "pointer");
  await card.click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Open WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/971557347459/);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  expect(alerted).toBe(false);
});

test("the Instagram card opens the stable's Instagram in a new tab", async ({
  page,
}) => {
  await page.goto("/en");
  const link = section(page).getByRole("link", { name: /Instagram/ });
  await expect(link).toHaveAttribute(
    "href",
    "https://www.instagram.com/alleithracing/",
  );
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
});

test("the Contact page button opens the real Contact page", async ({
  page,
}) => {
  await page.goto("/en");
  await section(page).getByRole("link", { name: "Contact page" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Contact us" }),
  ).toBeVisible();
});

test("shows translated content in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const contact = section(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "تحدّث إلى الإسطبل" }),
  ).toBeVisible();
  await expect(
    contact.getByRole("heading", { level: 3, name: "زيارة الإسطبل" }),
  ).toBeVisible();
  await expect(contact.getByRole("link", { name: /إنستغرام/ })).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the section is shown right away", async ({ page }) => {
    await page.goto("/en");
    await expect(section(page).locator("[data-reveal]")).toHaveCount(0);
  });
});

test("shows the three social profiles, each opening in a new tab", async ({
  page,
}) => {
  await page.goto("/en");
  const socials = section(page).getByRole("list").nth(1).getByRole("link");
  await expect(socials).toHaveCount(3);
  for (const [name, href] of [
    ["Instagram", "https://www.instagram.com/alleithracing/"],
    ["TikTok", "https://www.tiktok.com/@.al.laith.stables"],
    ["Facebook", "https://www.facebook.com/profile.php?id=61575973918382"],
  ]) {
    const link = section(page).getByRole("link", { name: new RegExp(name) });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
});
