import { expect, type Page, test } from "@playwright/test";

const heroSlide = (page: Page, n: number) =>
  page.getByRole("group", { name: `${n} of 3`, includeHidden: true });

test("the first visit doesn't fade the page in (the starting gate already covers it)", async ({
  page,
}) => {
  await page.goto("/en");
  const opacity = await page
    .getByRole("main")
    .evaluate((el) => getComputedStyle(el.parentElement!).opacity);
  expect(opacity).toBe("1");
});

test("the hero's first photo — the biggest thing on screen — is fetched first and eagerly", async ({
  page,
}) => {
  await page.goto("/en");
  const img = heroSlide(page, 1).locator("img");
  await expect(img).toHaveAttribute("fetchpriority", "high");
  await expect(img).not.toHaveAttribute("loading", "lazy");
});

test("photos further down the page wait until they're needed", async ({
  page,
}) => {
  await page.goto("/en");
  const teamPhoto = page
    .getByRole("region", { name: "Team members — scroll sideways" })
    .getByRole("img")
    .first();
  await expect(teamPhoto).toHaveAttribute("loading", "lazy");
});

test("hero photos arrive as small, modern image files", async ({ page }) => {
  const responses: { type: string; bytes: number }[] = [];
  page.on("response", async (res) => {
    if (
      res.url().includes("/_next/image") &&
      res.url().includes("prix-de-l-abbaye-longchamp")
    ) {
      const body = await res.body().catch(() => Buffer.alloc(0));
      responses.push({
        type: res.headers()["content-type"] ?? "",
        bytes: body.length,
      });
    }
  });
  await page.goto("/en");
  await expect
    .poll(() => responses.length, { timeout: 15_000 })
    .toBeGreaterThan(0);
  for (const { type, bytes } of responses) {
    expect(type).toBe("image/avif");
    expect(bytes).toBeLessThan(200 * 1024);
  }
});

test("the logo file isn't bigger than it's ever shown", async ({ page }) => {
  await page.goto("/en");
  const width = await page
    .getByRole("banner")
    .getByRole("img")
    .first()
    .evaluate((img: HTMLImageElement) => img.naturalWidth);
  expect(width).toBeLessThanOrEqual(256);
});

test("the browser tab and app icons sit on a white background", async ({
  page,
}) => {
  await page.goto("/en");
  const hrefs = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
  hrefs.push(
    new URL("/icon-192.png", page.url()).href,
    new URL("/icon-512.png", page.url()).href,
  );
  expect(hrefs.length).toBeGreaterThanOrEqual(4);

  for (const href of hrefs) {
    const corner = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      return [...ctx.getImageData(1, 1, 1, 1).data];
    }, href);
    expect(corner, href).toEqual([255, 255, 255, 255]);
  }
});
