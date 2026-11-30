import { expect, type Page, test } from "@playwright/test";

/**
 * Records every page-change animation the browser runs, by wrapping
 * document.startViewTransition (what React's <ViewTransition> uses).
 */
async function recordViewTransitions(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __transitions: { pseudo: string; duration: number }[][];
    };
    w.__transitions = [];
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    document.startViewTransition = ((arg: Parameters<typeof original>[0]) => {
      const transition = original(arg);
      transition.ready
        .then(() => {
          w.__transitions.push(
            document.documentElement
              .getAnimations({ subtree: true })
              .map((a) => ({
                pseudo:
                  (a.effect as KeyframeEffect | null)?.pseudoElement ?? "",
                duration: Number(a.effect?.getComputedTiming().duration ?? 0),
              }))
              .filter((a) => a.pseudo.startsWith("::view-transition")),
          );
        })
        .catch(() => {});
      return transition;
    }) as typeof document.startViewTransition;
  });
}

const transitions = (page: Page) =>
  page.evaluate(
    () =>
      (
        window as unknown as {
          __transitions: { pseudo: string; duration: number }[][];
        }
      ).__transitions,
  );

test("moving from the homepage to Contact cross-fades the old page out and the new one in", async ({
  page,
}) => {
  await recordViewTransitions(page);
  await page.goto("/en");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Contact Us" })
    .click();
  await page.waitForURL(/\/en\/contact$/);
  await expect
    .poll(async () => (await transitions(page)).length)
    .toBeGreaterThan(0);

  const [first] = await transitions(page);
  const pseudos = first.map((a) => a.pseudo);
  expect(pseudos.some((p) => p.startsWith("::view-transition-old"))).toBe(true);
  expect(pseudos.some((p) => p.startsWith("::view-transition-new"))).toBe(true);
  expect(Math.max(...first.map((a) => a.duration))).toBeGreaterThan(200);
});

test("going back home from Contact animates too", async ({ page }) => {
  await recordViewTransitions(page);
  await page.goto("/en/contact");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Al Leith Racing — home" })
    .click();
  await page.waitForURL(/^https?:\/\/[^/]+\/$/);
  await expect
    .poll(async () => (await transitions(page)).length)
    .toBeGreaterThan(0);
});

test("the header stays put while the page content changes", async ({
  page,
}) => {
  await recordViewTransitions(page);
  await page.goto("/en");
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Contact Us" })
    .click();
  await page.waitForURL(/\/en\/contact$/);
  await expect
    .poll(async () => (await transitions(page)).length)
    .toBeGreaterThan(0);
  const [first] = await transitions(page);
  const header = first.filter((a) => a.pseudo.includes("site-header"));
  for (const a of header) expect(a.duration).toBe(0);
});

test("the very first page load doesn't animate (the starting gate covers it)", async ({
  page,
}) => {
  await recordViewTransitions(page);
  await page.goto("/en/contact");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(await transitions(page)).toEqual([]);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("pages swap instantly", async ({ page }) => {
    await recordViewTransitions(page);
    await page.goto("/en");
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Contact Us" })
      .click();
    await page.waitForURL(/\/en\/contact$/);
    await expect
      .poll(async () => (await transitions(page)).length)
      .toBeGreaterThan(0);
    const [first] = await transitions(page);
    for (const a of first) expect(a.duration).toBe(0);
  });
});
