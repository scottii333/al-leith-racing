import { expect, type Page, test } from "@playwright/test";

// app.localhost reaches this computer like localhost, but carries the app's address,
// so these tests go through the same proxy rules as app.al-leithracing.com.
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const APP = `http://app.localhost:${PORT}`;

const STAGE_LABEL =
  "Three phones showing sample Updates, Races and Wins screens from the app";

// A link press waits for the welcome gate to finish, as a visitor would see it.
const gateDone = (page: Page) =>
  expect(page.locator("#starting-gate")).toHaveCSS("visibility", "hidden", {
    timeout: 6_000,
  });

// The page is ready for presses once the browser has drawn the phones.
const ready = (page: Page) =>
  expect(
    page.getByRole("img", { name: STAGE_LABEL }).locator("canvas").first(),
  ).toBeAttached({ timeout: 10_000 });

const pressed = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "Screen in front" })
    .getByRole("button", { name });

test.describe("the app address", () => {
  test("the bare address opens the English page", async ({ request }) => {
    const response = await request.get(`${APP}/`, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(new URL(response.headers()["location"], APP).pathname).toBe("/en");
  });

  test("an Arabic browser opens the Arabic page", async ({ request }) => {
    const response = await request.get(`${APP}/`, {
      maxRedirects: 0,
      headers: { "Accept-Language": "ar" },
    });
    expect(new URL(response.headers()["location"], APP).pathname).toBe("/ar");
  });

  test("any other address goes to the same page on the website", async ({
    request,
  }) => {
    const response = await request.get(`${APP}/about?x=1`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(308);
    const location = new URL(response.headers()["location"]);
    expect(location.hostname).not.toBe("app.localhost");
    expect(`${location.pathname}${location.search}`).toBe("/about?x=1");
  });

  test("an address starting with two slashes never leaves the website", async ({
    request,
  }) => {
    const response = await request.get(`${APP}//example.com/x`, {
      maxRedirects: 0,
    });
    const location = new URL(response.headers()["location"], APP);
    expect(location.hostname).not.toBe("example.com");
  });

  test("the page's inside address moves to the short one", async ({
    request,
  }) => {
    const response = await request.get(`${APP}/members-app/ar`, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(308);
    expect(new URL(response.headers()["location"], APP).pathname).toBe("/ar");
  });

  test("the website still opens the page for previews", async ({ page }) => {
    await page.goto("/members-app/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Fourteen trainers.",
    );
  });
});

test.describe("the app page in English", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${APP}/en`);
  });

  test("shows the app's name, the stores and the invitation rule", async ({
    page,
  }) => {
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fourteen trainers. One app for the stable.",
    );
    const main = page.getByRole("main");
    await expect(main.getByText("App Store")).toBeVisible();
    await expect(main.getByText("Google Play")).toBeVisible();
    await expect(main.getByText("Coming soon", { exact: true })).toBeVisible();
    await expect(
      main.getByText(
        "Accounts are by invitation from Al Leith Racing. There is no sign-up.",
      ),
    ).toBeVisible();
  });

  test("has none of the website's header, footer or chat button", async ({
    page,
  }) => {
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /whatsapp/i })).toHaveCount(0);
    await expect(
      page.getByRole("navigation", { name: "Al Leith Racing links" }),
    ).toBeVisible();
  });

  test("tells search engines its own address and both languages", async ({
    page,
  }) => {
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://app.al-leithracing.com/en",
    );
    await expect(page.locator('link[hreflang="ar"]')).toHaveAttribute(
      "href",
      "https://app.al-leithracing.com/ar",
    );
    const jsonLd = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(jsonLd).toContain('"MobileApplication"');
    expect(jsonLd).toContain('"SportsOrganization"');
  });

  test("the language link opens the Arabic page", async ({ page }) => {
    await gateDone(page);
    await page.getByRole("link", { name: "العربية" }).click();
    await expect(page).toHaveURL(`${APP}/ar`, { timeout: 10_000 });
  });

  test("shows the phones in 3D", async ({ page }) => {
    const stage = page.getByRole("img", { name: STAGE_LABEL });
    await expect(stage).toBeVisible();
    await expect(stage.locator("canvas")).toHaveCount(1);
  });

  test("the buttons bring each screen to the front", async ({ page }) => {
    await expect(pressed(page, "Updates")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await pressed(page, "Wins").click();
    await expect(pressed(page, "Wins")).toHaveAttribute("aria-pressed", "true");
    await expect(pressed(page, "Updates")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("turns to the next screen by itself", async ({ page }) => {
    await expect(pressed(page, "Races")).toHaveAttribute(
      "aria-pressed",
      "true",
      { timeout: 10_000 },
    );
  });
});

test.describe("with less motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the phones stay on the chosen screen", async ({ page }) => {
    await page.goto(`${APP}/en`);
    await expect(
      page.getByRole("img", { name: STAGE_LABEL }).locator("canvas"),
    ).toHaveCount(1);
    await page.waitForTimeout(6000);
    await expect(pressed(page, "Updates")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

test.describe("the starting gate", () => {
  const gate = (page: Page) => page.locator("#starting-gate");
  const phase = (page: Page) => gate(page).getAttribute("data-phase");
  const done = (page: Page) =>
    expect(gate(page)).toHaveCSS("visibility", "hidden", { timeout: 6_000 });

  test("plays on the first visit, and not again on a refresh", async ({
    page,
  }) => {
    await page.goto(`${APP}/en`);
    await expect(gate(page)).not.toHaveCSS("display", "none");
    await expect(gate(page).locator("img")).toHaveCount(1);
    await done(page);
    await page.reload();
    await expect(gate(page)).toHaveCSS("display", "none");
  });

  test("the theme button closes the gate, switches behind it, then opens", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`${APP}/en`);
    await done(page);
    await ready(page);
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect.poll(() => phase(page)).toBe("closing");
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect.poll(() => phase(page)).toBe("opening");
    await done(page);
  });

  test("the logo closes the gate before going to the website", async ({
    page,
  }) => {
    // The website is answered here, so the test never leaves this computer.
    await page.route(
      (url) => !url.hostname.startsWith("app.localhost"),
      (route) =>
        route.fulfill({ contentType: "text/html", body: "<p>website</p>" }),
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(`${APP}/en`);
    await done(page);
    await page.getByRole("link", { name: "Al Leith Racing" }).click();
    await expect.poll(() => phase(page)).toBe("closing");
    await expect(page).not.toHaveURL(/app\.localhost/);
  });

  test("plays again when switching language", async ({ page }) => {
    await page.goto(`${APP}/en`);
    await done(page);
    await page.getByRole("link", { name: "العربية" }).click();
    await expect(page).toHaveURL(`${APP}/ar`);
    await expect(gate(page)).not.toHaveCSS("display", "none");
  });
});

test.describe("light and dark", () => {
  test("opens light even on a device set to dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto(`${APP}/en`);
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  });

  test("the button switches to dark, and the choice is remembered", async ({
    page,
  }) => {
    await page.goto(`${APP}/en`);
    const html = page.locator("html");
    await ready(page);
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(html).toHaveClass(/\bdark\b/);
    await page.reload();
    await expect(html).toHaveClass(/\bdark\b/);
    await ready(page);
    await page.getByRole("button", { name: "Toggle theme" }).click();
    await expect(html).not.toHaveClass(/\bdark\b/);
  });
});

test.describe("without 3D", () => {
  test("shows the same screens as flat pictures", async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (type.startsWith("webgl")) return null;
        return (original as (...args: unknown[]) => unknown).call(
          this,
          type,
          ...rest,
        );
      } as typeof original;
    });
    await page.goto(`${APP}/en`);
    const stage = page.getByRole("img", { name: STAGE_LABEL });
    await expect(stage.locator("canvas")).toHaveCount(3);
    await pressed(page, "Races").click();
    await expect(pressed(page, "Races")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});

test.describe("the app page in Arabic", () => {
  test("reads right to left in Arabic", async ({ page }) => {
    await page.goto(`${APP}/ar`);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "أربعة عشر مدرّبًا. تطبيق واحد للإسطبل.",
    );
    await expect(
      page.getByRole("group", { name: "الشاشة في الأمام" }),
    ).toBeVisible();
    await gateDone(page);
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(`${APP}/en`, { timeout: 10_000 });
  });
});

const WIDTHS = [320, 390, 768, 1024, 1440];

for (const locale of ["en", "ar"]) {
  for (const width of WIDTHS) {
    test(`nothing sticks out sideways at ${width}px (${locale})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${APP}/${locale}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
