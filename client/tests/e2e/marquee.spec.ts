import { expect, type Page, test } from "@playwright/test";

const translateX = (page: Page) =>
  page
    .getByRole("region", { name: "Where we compete" })
    .locator('[class*="animate-[marquee"]')
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("marquee scrolls left in English", async ({ page }) => {
  await page.goto("/en");
  const start = await translateX(page);
  await page.waitForTimeout(1_000);
  expect(await translateX(page)).toBeLessThan(start);
});

test("marquee scrolls right in Arabic", async ({ page }) => {
  await page.goto("/ar");
  const track = page
    .getByRole("region", { name: "أين ننافس" })
    .locator('[class*="animate-[marquee"]');
  const read = () =>
    track.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const start = await read();
  await page.waitForTimeout(1_000);
  expect(await read()).toBeGreaterThan(start);
});

test("screen readers get each value once, not the repeats", async ({
  page,
}) => {
  await page.goto("/en");
  const region = page.getByRole("region", { name: "Where we compete" });
  await expect(region.getByRole("listitem")).toHaveCount(8);
});

const FLAG_COLOURS = {
  uae: "#00732f",
  uk: "#00247d",
  france: "#0055a4",
  morocco: "#c1272d",
} as const;

/** Which country's flag each listed racecourse shows, read from the flag's own colours. */
async function flagsOf(items: import("@playwright/test").Locator) {
  return items.evaluateAll((lis, colours) => {
    return lis.map((li) => {
      const svg = li.querySelector("svg");
      if (!svg) return null;
      const fills = Array.from(svg.querySelectorAll("[fill]")).map((el) =>
        el.getAttribute("fill"),
      );
      return (
        Object.entries(colours).find(([, colour]) =>
          fills.includes(colour),
        )?.[0] ?? "unknown"
      );
    });
  }, FLAG_COLOURS);
}

test("every racecourse shows the flag of its country", async ({ page }) => {
  await page.goto("/en");
  const region = page.getByRole("region", { name: "Where we compete" });
  const items = region.locator("ul").first().locator("li:not([aria-hidden])");
  await expect(items).toHaveCount(8);
  expect(await flagsOf(items)).toEqual([
    "uae", // Meydan
    "uae", // Jebel Ali
    "uae", // Abu Dhabi
    "uae", // Al Ain
    "france", // ParisLongchamp
    "uk", // Newbury
    "uk", // Beverley
    "morocco", // Casablanca-Anfa
  ]);
  // The flag is the first thing in each line, in front of the name, and hidden from
  // screen readers (the name already says the country).
  await expect(items.first().locator("svg")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  expect(
    await items
      .first()
      .evaluate((li) => li.querySelector("span")?.firstElementChild?.tagName),
  ).toBe("svg");
});

test("the About page's racecourse marquee has the flags too", async ({
  page,
}) => {
  await page.goto("/en/about");
  const region = page.getByRole("region", { name: "Where we compete" });
  const items = region.locator("ul").first().locator("li:not([aria-hidden])");
  expect(await flagsOf(items)).toHaveLength(8);
  expect(
    (await flagsOf(items)).every((flag) => flag !== null && flag !== "unknown"),
  ).toBe(true);
});

test("the Calendar page's race days show the flag of their racecourse's country", async ({
  page,
}) => {
  await page.goto("/en/calendar");
  const region = page.getByRole("region", { name: "Race days" });
  const items = region.locator("ul").first().locator("li:not([aria-hidden])");
  await expect(items).toHaveCount(13);
  // Newest first: 4 Oct 2026 ParisLongchamp is France; 6 Mar 2026 Meydan is the UAE.
  const flags = await flagsOf(items);
  expect(flags[0]).toBe("france");
  expect(flags).toContain("uae");
  expect(flags).toContain("uk");
  expect(flags).toContain("morocco");
  expect(flags.every((flag) => flag !== null && flag !== "unknown")).toBe(true);
});

test("flags are mirrored into the Arabic marquee, in front of the name on the right", async ({
  page,
}) => {
  await page.goto("/ar");
  const region = page.getByRole("region", { name: "أين ننافس" });
  const items = region.locator("ul").first().locator("li:not([aria-hidden])");
  await expect(items).toHaveCount(8);
  expect((await flagsOf(items))[4]).toBe("france");
});

for (const [path, region, icon] of [
  ["/en/team", "Al Leith Racing horses", "lucide-chess-knight"],
  ["/en/achievements", "Races won", "lucide-trophy"],
  ["/en/news", "Latest race reports", "lucide-newspaper"],
] as const) {
  test(`${path}: every line of the marquee starts with its small picture, not plain text`, async ({
    page,
  }) => {
    await page.goto(path);
    const items = page
      .getByRole("region", { name: region })
      .locator("ul")
      .first()
      .locator("li:not([aria-hidden])");
    const count = await items.count();
    expect(count).toBeGreaterThan(5);
    const withIcon = await items.evaluateAll(
      (lis, cls) =>
        lis.filter((li) => {
          const first = li.querySelector("span")?.firstElementChild;
          return (
            first?.tagName.toLowerCase() === "svg" &&
            first.classList.contains(cls) &&
            first.getAttribute("aria-hidden") === "true"
          );
        }).length,
      icon,
    );
    expect(withIcon).toBe(count);
  });
}

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("stays still", async ({ page }) => {
    await page.goto("/en");
    const start = await translateX(page);
    await page.waitForTimeout(1_000);
    expect(await translateX(page)).toBe(start);
  });
});
