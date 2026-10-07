import { expect, type Page, test } from "@playwright/test";

const gallery = (page: Page) =>
  page.getByRole("region", { name: "From the arena" });
const dialog = (page: Page) =>
  page.getByRole("dialog", { name: "Leith Jumping photographs" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/leith-jumping");
});

test("has one main heading, the real sentence, and a collage of three photographs", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Leith Jumping" }),
  ).toBeVisible();
  await expect(
    page
      .getByText(
        "Leith Jumping takes the Al Leith Racing name into show jumping.",
      )
      .first(),
  ).toBeVisible();
  // The collage is decoration (the gallery below describes every photograph).
  const collage = page.locator("main section").first().locator("img");
  await expect(collage).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await expect(collage.nth(i)).toHaveAttribute("aria-hidden", "true");
    await expect(collage.nth(i)).toHaveAttribute("alt", "");
  }
  await expect(page.getByText("8 photographs", { exact: true })).toBeVisible();
});

test("the title never runs into the photographs", async ({ page }) => {
  const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  const collage = page.locator("main section").first().locator("img");
  const left = Math.min(
    ...(await collage.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().left),
    )),
  );
  expect(title.x + title.width).toBeLessThan(left);
});

test("has no highlight or glowing blobs, and starts below the header so the menu stays readable", async ({
  page,
}) => {
  const hero = page.locator("main section").first();
  await expect(
    hero.locator('div[aria-hidden="true"][class*="from-beige-50"]'),
  ).toHaveCount(0);
  await expect(hero.locator('div[class*="blur-3xl"]')).toHaveCount(0);
  const header = (await page.getByRole("banner").boundingBox())!;
  const top = (await hero.boundingBox())!;
  expect(top.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
});

test("See the photographs jumps to the gallery", async ({ page }) => {
  await page.getByRole("link", { name: "See the photographs" }).click();
  await expect(page).toHaveURL(/#gallery$/);
  await expect(
    page.getByRole("heading", { level: 2, name: "From the arena" }),
  ).toBeInViewport();
});

test("has a marquee under the hero, each line starting with the horse sign", async ({
  page,
}) => {
  const marquee = page.getByRole("region", {
    name: "Leith Jumping",
    exact: true,
  });
  const items = marquee.locator("ul").first().locator("li:not([aria-hidden])");
  await expect(items).toHaveText([
    "Leith Jumping",
    "Show jumping",
    "Al Leith Racing",
  ]);
  const icons = await items.evaluateAll((lis) =>
    lis.map((li) =>
      li
        .querySelector("span")
        ?.firstElementChild?.classList.contains("lucide-chess-knight"),
    ),
  );
  expect(icons).toEqual([true, true, true]);
});

test("the menu lists the pages in order: About, Team, Leith Jumping, Achievements, Calendar, News, Contact Us", async ({
  page,
}) => {
  const links = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link");
  await expect(links).toHaveText([
    "About",
    "Team",
    "Leith Jumping",
    "Achievements",
    "Calendar",
    "News",
    "Contact Us",
  ]);
});

test("shows all eight photographs, each with its own description", async ({
  page,
}) => {
  const buttons = gallery(page).getByRole("button");
  await expect(buttons).toHaveCount(8);
  await expect(
    gallery(page).getByRole("button", {
      name: /Enlarge photo: A rider in navy jumps a brown horse head-on/,
    }),
  ).toBeVisible();
  await expect(gallery(page).getByText("8 photographs")).toBeVisible();
});

test("a photo opens large, and previous, next, the arrow keys and Escape work", async ({
  page,
}) => {
  await gallery(page).getByRole("button").nth(1).click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 2 of 8");
  await expect(
    dialog(page).getByRole("button", { name: "Close" }),
  ).toBeFocused();
  await expect(
    dialog(page).getByRole("img", {
      name: /head-on over a yellow and black fence/,
    }),
  ).toBeVisible();

  await dialog(page).getByRole("button", { name: "Next photo" }).click();
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 3 of 8");
  await dialog(page).getByRole("button", { name: "Previous photo" }).click();
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 2 of 8");

  await page.keyboard.press("ArrowRight");
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 3 of 8");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 1 of 8");
  // It wraps around at the start.
  await page.keyboard.press("ArrowLeft");
  await expect(dialog(page).getByRole("status")).toHaveText("Photo 8 of 8");

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
});

test("the close button closes it, and the viewer fills the screen", async ({
  page,
}) => {
  await gallery(page).getByRole("button").first().click();
  const popup = dialog(page);
  await expect(popup).toBeVisible();
  const box = (await popup.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(box.width).toBe(viewport.width);
  expect(box.height).toBe(viewport.height);
  await popup.getByRole("button", { name: "Close" }).click();
  await expect(popup).toBeHidden();
});

test("tells search engines it is an image gallery of eight photos, by the same organization", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/Leith Jumping/);
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent())!,
  )["@graph"] as Record<string, unknown>[];
  expect(graph.map((node) => node["@type"])).toEqual([
    "ImageGallery",
    "SportsOrganization",
    "BreadcrumbList",
  ]);
  const media = graph[0].associatedMedia as {
    contentUrl: string;
    description: string;
  }[];
  expect(media).toHaveLength(8);
  expect(media[0].contentUrl).toMatch(/^https?:\/\/.+\/_next\/static\/media\//);
  expect(media.every((m) => m.description.length > 20)).toBe(true);
  expect((graph[0].publisher as { "@id": string })["@id"]).toBe(
    graph[1]["@id"],
  );
});

test("is in the menu, marked as the current page, and in the footer", async ({
  page,
}) => {
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(
    nav.getByRole("link", { name: "Leith Jumping" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page
      .getByRole("contentinfo")
      .getByRole("navigation", { name: "Quick Links" })
      .getByRole("link", { name: "Leith Jumping" }),
  ).toBeVisible();
});

test("the homepage button opens this page", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "View Leith Jumping" }).first().click();
  await expect(page).toHaveURL(/\/en\/leith-jumping$/);
});

test("ends with the Talk to the stable block", async ({ page }) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeAttached();
});

test("works in Arabic, right to left, and the arrows are mirrored in the viewer", async ({
  page,
}) => {
  await page.goto("/ar/leith-jumping");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "Leith Jumping" }),
  ).toBeVisible();
  const arabicGallery = page.getByRole("region", { name: "من الحلبة" });
  await expect(arabicGallery.getByRole("button")).toHaveCount(8);
  await arabicGallery.getByRole("button").first().click();
  const viewer = page.getByRole("dialog", { name: "صور Leith Jumping" });
  await expect(viewer.getByRole("status")).toHaveText("الصورة 1 من 8");
  await expect(viewer.getByRole("button", { name: "إغلاق" })).toBeFocused();
  // In right-to-left, the left arrow key goes forward.
  await page.keyboard.press("ArrowLeft");
  await expect(viewer.getByRole("status")).toHaveText("الصورة 2 من 8");
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("status")).toHaveText("الصورة 1 من 8");
});
