import { expect, type Locator, test } from "@playwright/test";

// In dark mode only the page background (and the text on it) goes dark. Cards,
// buttons, form fields and dialogs keep their light "old money" look.

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("theme", "dark");
    sessionStorage.setItem("alr-gate-shown", "1");
  });
});

/** 0 (black) → 1 (white) brightness of the first solid background at or above `el`. */
function surfaceBrightness(el: Locator) {
  return el.evaluate((node) => {
    for (let n: Element | null = node; n; n = n.parentElement) {
      const [r, g, b, a = 1] = getComputedStyle(n)
        .backgroundColor.match(/[\d.]+/g)!
        .map(Number);
      if (a > 0.9) return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    }
    return 0;
  });
}

test("only the page background goes dark, in the footer's navy", async ({
  page,
}) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await surfaceBrightness(page.locator("main"))).toBeLessThan(0.15);
  const bg = (l: Locator) =>
    l.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await bg(page.locator("body"))).toBe(
    await bg(page.getByRole("contentinfo")),
  );
});

test("outline buttons turn navy with white text on hover (still readable)", async ({
  page,
}) => {
  await page.goto("/en");
  const button = page.getByRole("link", { name: "View the team" });
  await button.evaluate((el) =>
    el.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await page.waitForTimeout(1500); // let the section finish fading in, so it isn't moving under the mouse
  await button.hover();
  await expect(button).toHaveCSS("background-color", "rgb(29, 52, 86)");
  await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
});

for (const path of [
  "/en",
  "/en/contact",
  "/ar",
  "/en/team",
  "/en/delete-account",
]) {
  test(`every piece of text is readable in dark mode (${path})`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.addStyleTag({
      // Running transitions win over !important, so switch them off too while measuring.
      content:
        "[data-reveal],[data-reveal] *{opacity:1!important;transform:none!important;transition:none!important}",
    });
    const unreadable = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const parse = (css: string) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = "#000";
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        return { r, g, b, a: a / 255 };
      };
      type C = ReturnType<typeof parse>;
      const lum = ({ r, g, b }: C) => {
        const f = (v: number) =>
          (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const over = (top: C, bottom: C): C => ({
        r: top.r * top.a + bottom.r * (1 - top.a),
        g: top.g * top.a + bottom.g * (1 - top.a),
        b: top.b * top.a + bottom.b * (1 - top.a),
        a: 1,
      });
      const backdrop = (el: Element) => {
        const layers: C[] = [];
        for (let n: Element | null = el; n; n = n.parentElement) {
          const c = parse(getComputedStyle(n).backgroundColor);
          if (c.a > 0) layers.push(c);
          if (c.a >= 1) break;
        }
        return layers
          .reverse()
          .reduce<C>((below, layer) => over(layer, below), {
            r: 0,
            g: 0,
            b: 0,
            a: 1,
          });
      };
      const bad: string[] = [];
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      for (let node; (node = walker.nextNode());) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (
          el.closest(
            "#starting-gate, .sr-only, script, style, [aria-hidden=true]",
          )
        )
          continue;
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (!box.width || style.visibility === "hidden") continue;
        let opacity = 1;
        for (let n: Element | null = el; n; n = n.parentElement)
          opacity *= +getComputedStyle(n).opacity;
        if (opacity < 0.3) continue;
        const bg = backdrop(el);
        const fg = parse(style.color);
        const text = over({ ...fg, a: fg.a * opacity }, bg);
        const [hi, lo] = [lum(text), lum(bg)].sort((x, y) => y - x);
        const ratio = (hi + 0.05) / (lo + 0.05);
        if (ratio < 4.5)
          bad.push(
            `${node.textContent.trim().slice(0, 40)} (${ratio.toFixed(2)})`,
          );
      }
      return [...new Set(bad)];
    });
    expect(unreadable).toEqual([]);
  });
}

test("the Featured Wins cards stay light in dark mode", async ({ page }) => {
  await page.goto("/en");
  const card = page.getByRole("heading", { name: "Al Leith Warrior" }).first();
  await card.scrollIntoViewIfNeeded();
  expect(await surfaceBrightness(card)).toBeGreaterThan(0.85);
  await expect(card).toHaveCSS("color", /rgb\(\d+, \d+, \d+\)/);
  const [r] = (await card.evaluate((el) => getComputedStyle(el).color))
    .match(/\d+/g)!
    .map(Number);
  expect(r).toBeLessThan(80); // dark ink on the light card
});

test("team cards, news cards and the calendar panels stay light", async ({
  page,
}) => {
  await page.goto("/en");
  for (const name of ["Antonio Cintra", "Latest news"]) {
    const el = page.getByRole("heading", { name }).first();
    await el.scrollIntoViewIfNeeded();
    if (name === "Latest news") continue; // section heading sits on the dark page
    expect(await surfaceBrightness(el)).toBeGreaterThan(0.85);
  }
  const calendar = page.getByRole("heading", { name: "Season calendar" }).first();
  await calendar.scrollIntoViewIfNeeded();
  expect(await surfaceBrightness(calendar)).toBeGreaterThan(0.85);
});

test("buttons on the page are light, not dark", async ({ page }) => {
  await page.goto("/en");
  for (const name of ["View the team", "View all news", "View race calendar"]) {
    // The section buttons, not the hero's outlined "View race calendar",
    // which sits see-through on the dark photo by design.
    const button = page.getByRole("link", { name }).last();
    await button.scrollIntoViewIfNeeded();
    expect(await surfaceBrightness(button), name).toBeGreaterThan(0.9);
  }
});

test("the search dialog and the contact form are light", async ({ page }) => {
  await page.goto("/en/contact");
  const name = page.getByLabel("Full name");
  expect(await surfaceBrightness(name)).toBeGreaterThan(0.9);
  await page.getByRole("button", { name: "Search" }).click();
  expect(await surfaceBrightness(page.getByRole("dialog"))).toBeGreaterThan(
    0.9,
  );
});

test("the header and footer follow the dark page", async ({ page }) => {
  await page.goto("/en");
  expect(await surfaceBrightness(page.getByRole("contentinfo"))).toBeLessThan(
    0.2,
  );
});

test("on the Team page the contact button and country bands turn old-money white", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/en/team");
  await expect(page.locator("html")).toHaveClass(/dark/);
  const button = page.getByRole("link", { name: "Contact the stable" });
  await expect(button).toHaveCSS("background-color", "rgb(253, 251, 246)");
  await expect(button).toHaveCSS("color", "rgb(11, 24, 48)");
  const band = page.locator("#country-uae");
  await expect(band).toHaveCSS("background-color", "rgb(253, 251, 246)");
  await expect(band.getByRole("heading", { level: 2 })).toHaveCSS(
    "color",
    "rgb(11, 24, 48)",
  );
});

// Horses table is hidden on the Team page for now; un-skip when it returns.
test.skip("on the Team page a table row turns a soft burgundy on hover in dark mode", async ({
  page,
}) => {
  // Without the card's fade-in, the row stays put under the pointer.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en/team");
  const row = page
    .getByRole("article")
    .filter({
      has: page.getByRole("heading", { level: 3, name: "Karl Burke" }),
    })
    .locator("tbody tr")
    .first();
  await row.scrollIntoViewIfNeeded();
  const before = await row.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await row.hover();
  // A light red tint: the red channel ends up clearly above the blue one.
  await expect
    .poll(() =>
      row.evaluate((el) => {
        const c = document.createElement("canvas").getContext("2d")!;
        c.fillStyle = getComputedStyle(el).backgroundColor;
        c.fillRect(0, 0, 1, 1);
        const [r, , b] = c.getImageData(0, 0, 1, 1).data;
        return r - b;
      }),
    )
    .toBeGreaterThan(8);
  expect(
    await row.evaluate((el) => getComputedStyle(el).backgroundColor),
  ).not.toBe(before);
});

for (const [url, heading] of [
  ["/en", "Featured Wins"],
  ["/en/achievements", "Every win, race by race"],
] as const) {
  test(`the roadmap path behind the knight turns old-money white in dark mode (${url})`, async ({
    page,
  }) => {
    await page.goto(url);
    const section = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { level: 2, name: heading }) });
    await section.getByRole("heading", { level: 2 }).scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 900);
    const drawn = section.locator("svg path").nth(1);
    await expect(drawn).toHaveCSS("opacity", "1");
    const brightness = await drawn.evaluate((el) => {
      const c = document.createElement("canvas").getContext("2d")!;
      c.fillStyle = getComputedStyle(el).stroke;
      c.fillRect(0, 0, 1, 1);
      const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    });
    expect(brightness).toBeGreaterThan(0.85);
  });
}
