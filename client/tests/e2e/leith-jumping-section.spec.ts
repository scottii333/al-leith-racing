import { expect, type Page, test } from "@playwright/test";

const section = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("shows Leith Jumping with a photo, right below the team section", async ({
  page,
}) => {
  await page.goto("/en");
  const jumping = section(page);
  await expect(jumping).toHaveCount(1);
  await expect(jumping.getByText("Introducing")).toBeVisible();
  await expect(
    jumping.getByText("Discover Leith Jumping, from Al Leith Racing."),
  ).toBeVisible();
  // It is a real feature, not a "coming soon" panel.
  await expect(jumping.getByText("Coming soon")).toHaveCount(0);
  const photo = jumping.getByRole("img", {
    name: /chestnut racehorse and its jockey/,
  });
  await expect(photo).toBeVisible();

  const order = await page
    .locator("main > section")
    .evaluateAll((els) =>
      els.map((el) => el.querySelector("h2")?.textContent ?? ""),
    );
  const at = (name: string) => order.findIndex((h) => h.includes(name));
  expect(at("Meet the team")).toBeGreaterThan(-1);
  expect(at("Leith Jumping")).toBe(at("Meet the team") + 1);
  expect(at("Leith Jumping")).toBeLessThan(at("Upcoming races"));
});

test("the photo sits on the right and runs to the edge of the screen", async ({
  page,
}) => {
  await page.goto("/en");
  const jumping = section(page);
  await jumping.scrollIntoViewIfNeeded();
  const text = (await jumping
    .getByRole("heading", { level: 2 })
    .boundingBox())!;
  const photo = (await jumping.locator("img").boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(photo.x).toBeGreaterThan(text.x + text.width - 1);
  expect(Math.round(photo.x + photo.width)).toBe(viewport.width);
});

test("uses the footer's navy in light and dark mode", async ({ page }) => {
  await page.goto("/en");
  const footerColour = await page
    .getByRole("contentinfo")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  await expect(section(page)).toHaveCSS("background-color", footerColour);

  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(section(page)).toHaveCSS("background-color", footerColour);
});

test("the View Leith Jumping button shows the coming-soon message and stays on the page", async ({
  page,
}) => {
  await page.goto("/en");
  const url = page.url();
  const button = section(page).getByRole("button", {
    name: "View Leith Jumping",
  });
  await expect(button).toHaveCSS("cursor", "pointer");
  await button.click();
  await expect(page.getByText("We're building this").first()).toBeVisible();
  expect(page.url()).toBe(url);
});

test("works in Arabic, with the photo mirrored to the left", async ({
  page,
}) => {
  await page.goto("/ar");
  const jumping = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Leith Jumping" }),
  });
  await expect(
    jumping.getByRole("button", { name: "عرض Leith Jumping" }),
  ).toBeVisible();
  await expect(jumping.getByRole("img")).toBeVisible();
  await jumping.scrollIntoViewIfNeeded();
  const text = (await jumping
    .getByRole("heading", { level: 2 })
    .boundingBox())!;
  const photo = (await jumping.locator("img").boundingBox())!;
  expect(photo.x + photo.width).toBeLessThan(text.x + 1);
});
