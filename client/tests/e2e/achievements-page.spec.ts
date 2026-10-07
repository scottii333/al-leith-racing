import { expect, type Page, test } from "@playwright/test";

import { solidPath } from "./trail-helpers";

const roadmap = (page: Page) =>
  page.locator("section").filter({
    has: page.getByRole("heading", {
      level: 2,
      name: "Every win, race by race",
    }),
  });

const markerY = (page: Page) =>
  page
    .locator("[data-achievements-marker]")
    .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);

test.beforeEach(async ({ page }) => {
  await page.goto("/en/achievements");
});

test("has one h1 and a lead with the wins per country", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Achievements" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      /11 wins confirmed in official race results since July 2025: 6 in the UAE, 4 in the UK and 1 in France/,
    ),
  ).toBeVisible();
});

test("a marquee scrolls the name of every race won, each once", async ({
  page,
}) => {
  const marquee = page.getByRole("region", { name: "Races won" });
  // The first copy of the list is read out; the repeats are hidden.
  const names = marquee.locator("ul").first().locator("li:not([aria-hidden])");
  await expect(names).toHaveCount(11);
  await expect(
    marquee.getByText("Prix de l'Abbaye de Longchamp").first(),
  ).toBeVisible();
  await expect(
    marquee.getByText("EBF Restricted Novice Stakes").first(),
  ).toBeAttached();
});

test("the roadmap lists all 11 wins, newest first, each with a real date", async ({
  page,
}) => {
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards).toHaveCount(11);
  await expect(cards.first()).toContainText(
    "Prix de l'Abbaye de Longchamp · ParisLongchamp",
  );
  await expect(cards.last()).toContainText(
    "EBF Restricted Novice Stakes · Catterick",
  );
  const dates = await cards
    .locator("time")
    .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")!));
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("the first win and its photo are shown straight away, the rest wait for the knight", async ({
  page,
}) => {
  await roadmap(page).scrollIntoViewIfNeeded();
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards.first()).not.toHaveAttribute("data-reveal", "hidden");
  await expect(
    cards
      .first()
      .getByRole("img", { name: /Prix de l'Abbaye de Longchamp 2026 banner/ }),
  ).toBeVisible();
  await expect(cards.nth(1)).toHaveAttribute("data-reveal", "hidden");
});

test("each win has its own photo, and the cards alternate sides", async ({
  page,
}) => {
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards.locator("img")).toHaveCount(11);
  const lefts = await cards.evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().left)),
  );
  expect(lefts[0]).toBeLessThan(lefts[1]);
  expect(lefts[2]).toBe(lefts[0]);
  expect(lefts[3]).toBe(lefts[1]);
});

test("the knight crosses to the next card, which then appears, and the path turns solid behind it", async ({
  page,
}) => {
  await roadmap(page)
    .getByRole("heading", { level: 2 })
    .scrollIntoViewIfNeeded();
  const markerX = () =>
    page
      .locator("[data-achievements-marker]")
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
  const solid = solidPath(
    roadmap(page).locator("[data-trail-solid]"),
    "[data-achievements-marker]",
  );
  const startX = await markerX();
  const second = roadmap(page).getByRole("listitem").nth(1);
  await second.evaluate((el) =>
    window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 300),
  );
  await expect(second).toHaveAttribute("data-reveal", "shown");
  await expect.poll(markerX).not.toBeCloseTo(startX, 0);
  await expect.poll(() => solid.visible()).toBeGreaterThan(100);
  // The solid stretch ends exactly at the knight, never ahead of it.
  expect(Math.abs(await solid.gapToKnight())).toBeLessThan(2);
  await expect(
    page.locator('[data-trail-node="passed"]').first(),
  ).toBeAttached();
});

test("the path is not solid anywhere before the knight has set off", async ({
  page,
}) => {
  const solid = solidPath(
    roadmap(page).locator("[data-trail-solid]"),
    "[data-achievements-marker]",
  );
  await expect(roadmap(page).locator("[data-trail-solid]")).toBeAttached();
  expect(await solid.visible()).toBe(0);
});

test("the knight travels the whole roadmap and turns with the path", async ({
  page,
}) => {
  await roadmap(page)
    .getByRole("heading", { level: 2 })
    .scrollIntoViewIfNeeded();
  const start = await markerY(page);
  await page.mouse.wheel(0, 1500);
  await expect.poll(() => markerY(page)).toBeGreaterThan(start);
  const turns = new Set<string>();
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 250);
    await page.waitForTimeout(150);
    turns.add(
      await page.locator("[data-achievements-marker]").evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return `${Math.sign(m.a)}:${Math.round(Math.atan2(m.b, m.a) * 10)}`;
      }),
    );
  }
  expect(turns.size).toBeGreaterThan(1);
});

test("describes every win to search engines as a race", async ({ page }) => {
  await expect(page).toHaveTitle(/Al Leith Racing achievements/);
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  const races = graph[0].mainEntity.itemListElement;
  expect(races).toHaveLength(11);
  expect(races[0].item["@type"]).toBe("SportsEvent");
  expect(races[0].item.startDate).toBe("2026-10-04");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/achievements");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "الإنجازات" }),
  ).toBeVisible();
  await expect(
    page
      .locator("section")
      .filter({
        has: page.getByRole("heading", {
          level: 2,
          name: "كل فوز، سباقًا بسباق",
        }),
      })
      .getByRole("listitem"),
  ).toHaveCount(11);
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the knight stays put and every win is shown", async ({ page }) => {
    await page.goto("/en/achievements");
    await roadmap(page)
      .getByRole("heading", { level: 2 })
      .scrollIntoViewIfNeeded();
    const start = await markerY(page);
    await page.mouse.wheel(0, 800);
    await page.waitForTimeout(300);
    expect(await markerY(page)).toBe(start);
    const cards = roadmap(page).getByRole("listitem");
    for (const i of [1, 5, 10]) {
      await expect(cards.nth(i)).not.toHaveAttribute("data-reveal", "hidden");
    }
  });
});

test("ends with the Talk to the stable block, which opens the contact page", async ({
  page,
}) => {
  // Without the fade-in, the button is not still moving when it is clicked.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeAttached();
  await page.getByRole("link", { name: "Contact the stable" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
});

test("Al Leith Thunder's Jebel Ali win shows the owner's own photo of the win", async ({
  page,
}) => {
  const card = page.locator("#win-thunder");
  const photo = card.getByRole("img", {
    name: "Al Leith Thunder and jockey Richard Mullen, in blue, galloping on the dirt track at Jebel Ali",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "al-leith-thunder-jebel-ali",
  );
});

test("Vercors' Meydan win shows the owner's own photo of the win", async ({
  page,
}) => {
  const photo = page.locator("#win-vercors").getByRole("img", {
    name: "Vercors and jockey Silvestre De Sousa, in blue, racing on the turf at Meydan under the lights",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("vercors-meydan");
});

test("Al Laith's Abu Dhabi win shows the owner's own photo of the race", async ({
  page,
}) => {
  const photo = page.locator("#win-alLaith").getByRole("img", {
    name: "Al Laith and jockey Richard Mullen, in blue, racing past the UAE President Cup banner at Abu Dhabi",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "al-laith-uae-president-cup",
  );
});

test("Miss Yechance's York win shows the owner's own photo of the win", async ({
  page,
}) => {
  const photo = page.locator("#win-yechanceYork").getByRole("img", {
    name: "Miss Yechance with jockey Jack Nicholls and two men in the winner's enclosure at York",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("miss-yechance-york");
});

test("Antrim's Meydan win shows the owner's own photo of the win", async ({
  page,
}) => {
  const photo = page.locator("#win-antrim").getByRole("img", {
    name: "Antrim and jockey Sam James, in blue, racing at Meydan under the lights",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("antrim-meydan");
});

test("Miss Yechance's DP World Express Handicap win shows the owner's own photo", async ({
  page,
}) => {
  const photo = page.locator("#win-yechanceDubai").getByRole("img", {
    name: /chestnut racehorse with a white blaze/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "miss-yechance-dp-world-express",
  );
});

test("Al Laith's Al Ain win shows the owner's own photo of the win", async ({
  page,
}) => {
  const photo = page.locator("#win-alLaithAlAin").getByRole("img", {
    name: "Al Laith and jockey Richard Mullen, in blue, winning at Al Ain under the lights",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("al-laith-al-ain");
});

for (const [id, alt, file] of [
  [
    "win-antrimNewcastle",
    "A grey racehorse and its jockey in blue silks winning a close finish on a dirt track",
    "antrim-newcastle",
  ],
  [
    "win-yechanceCatterick",
    "A chestnut racehorse with a white blaze and its jockey in navy silks and a red helmet racing in front of the field on the turf",
    "miss-yechance-catterick",
  ],
] as const) {
  test(`${id} shows the owner's own photo`, async ({ page }) => {
    const photo = page.locator(`#${id}`).getByRole("img", { name: alt });
    await expect(photo).toBeAttached();
    expect(await photo.getAttribute("src")).toContain(file);
  });
}
