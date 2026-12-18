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
      /Wins since July 2025 in the UAE, France, the UK and Morocco/,
    ),
  ).toBeVisible();
});

test("the summary gives the owner's results: UAE, Europe and the countries", async ({
  page,
}) => {
  const summary = page.getByRole("region", { name: "Results at a glance" });
  await expect(summary).toContainText("Wins in the UAE");
  await expect(summary).toContainText(
    "From 82 runs, plus 19 more placings — second, third and fourth — and AED 2,280,470 in UAE prize money.",
  );
  await expect(summary).toContainText("Wins in France and the UK");
  await expect(summary).toContainText(
    "Eight in France and five in the UK, plus 28 more placings — second, third and fourth.",
  );
  await expect(summary).toContainText("Countries, One Silk");
});

test("a marquee scrolls the name of every race won, each once", async ({
  page,
}) => {
  const marquee = page.getByRole("region", { name: "Races won" });
  // The first copy of the list is read out; the repeats are hidden.
  const names = marquee.locator("ul").first().locator("li:not([aria-hidden])");
  // 23 wins, but Al Laith won the UAE Breeders' Cup twice, so 22 race names.
  await expect(names).toHaveCount(22);
  await expect(
    marquee.getByText("Prix de l'Abbaye de Longchamp").first(),
  ).toBeVisible();
  await expect(
    marquee.getByText("EBF Restricted Novice Stakes").first(),
  ).toBeAttached();
});

test("the roadmap lists all 23 wins, newest first, each with a real date", async ({
  page,
}) => {
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards).toHaveCount(23);
  await expect(cards.first()).toContainText(
    "Restricted Novice Stakes · Chelmsford City",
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
  // Bring the roadmap's top into view, but stop before the knight starts moving
  // (it starts when the roadmap's top reaches the middle of the screen).
  // Scrolling the whole roadmap into view lands mid-way, where the knight
  // rightly reveals cards, which made this check a race against the animation.
  await roadmap(page).evaluate((section) => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top - window.innerHeight * 0.75,
      behavior: "instant",
    });
  });
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards.first()).not.toHaveAttribute("data-reveal", "hidden");
  await expect(
    cards.first().getByRole("img", {
      name: /Ezz Al Leith, number 1, and his jockey, in navy and silver silks and a pink helmet/,
    }),
  ).toBeVisible();
  // The second card still waits, even after the knight's easing would have finished.
  await page.waitForTimeout(1000);
  await expect(cards.nth(1)).toHaveAttribute("data-reveal", "hidden");
});

test("each win has its own photo, and the cards alternate sides", async ({
  page,
}) => {
  const cards = roadmap(page).getByRole("listitem");
  await expect(cards.locator("img")).toHaveCount(23);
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
  const second = roadmap(page).getByRole("listitem").nth(2);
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
  await expect(page).toHaveTitle("Achievements | Al Leith Racing");
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  const races = graph[0].mainEntity.itemListElement;
  expect(races).toHaveLength(23);
  expect(races[0].item["@type"]).toBe("SportsEvent");
  expect(races[0].item.startDate).toBe("2026-12-17");
  expect(races[0].item.endDate).toBe("2026-12-17");
  expect(races[0].item.eventStatus).toBe("https://schema.org/EventScheduled");
  expect(races[0].item.image).toContain("http");
  expect(races[0].item.performer.name).toBeTruthy();
  expect(races[0].item.organizer.name).toBeTruthy();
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
  ).toHaveCount(23);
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
    for (const i of [1, 5, 12]) {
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
    name: "A chestnut racehorse and its jockey in blue silks and a blue helmet racing on the dirt at night, with a Dubai Racing Club rail behind",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("antrim-meydan-night-race");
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
    "A chestnut racehorse and its jockey in blue silks and a blue helmet racing on the dirt at night, with a Dubai Racing Club rail behind",
    "antrim-meydan-night-race",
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

test.describe("short race facts beside the path", () => {
  const facts = (page: Page, i: number) =>
    roadmap(page).locator("[data-trail-facts]").nth(i);

  test("each win has three facts, shown once the knight has passed its dot", async ({
    page,
  }) => {
    await expect(roadmap(page).locator("[data-trail-facts]")).toHaveCount(23);
    // Before the knight sets off, not even the first win's facts are showing.
    await expect(
      roadmap(page).locator('[data-trail-facts="shown"]'),
    ).toHaveCount(0);
    // The tenth win (the Prix de l'Abbaye) is still ahead of the knight.
    await expect(facts(page, 9)).toHaveAttribute("data-trail-facts", "hidden");
    await expect(facts(page, 9).locator("dl")).not.toBeInViewport();

    const abbaye = roadmap(page).getByRole("listitem").nth(9);
    // Past the middle of the card, where its dot sits.
    await abbaye.evaluate((el) => {
      const box = el.getBoundingClientRect();
      window.scrollTo(
        0,
        box.top + box.height / 2 + scrollY - innerHeight * 0.2,
      );
    });
    await expect(facts(page, 9)).toHaveAttribute("data-trail-facts", "shown");
    const rows = facts(page, 9).locator("dl > div");
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toHaveText(/Distance\s*1,000m/);
    await expect(rows.nth(1)).toHaveText(/Margin\s*A nose/);
    await expect(rows.nth(2)).toHaveText(/Time\s*55\.08 seconds/);
    await expect(facts(page, 0)).toHaveAttribute("data-trail-facts", "shown");
    // A racecard: the horse, its number, and a sign in front of each fact.
    await expect(facts(page, 9)).toContainText("Miss Yechance");
    await expect(facts(page, 9)).toContainText("10");
    await expect(rows.locator("svg")).toHaveCount(3);
    await expect
      .poll(() =>
        facts(page, 9)
          .locator("dl")
          .evaluate((el) => {
            let node: Element | null = el;
            let opacity = 1;
            while (node) {
              opacity *= Number(getComputedStyle(node).opacity);
              node = node.parentElement;
            }
            return opacity;
          }),
      )
      .toBe(1);
  });

  test("the facts float on the open side of the dot, clear of the cards", async ({
    page,
  }) => {
    for (const i of [0, 1]) {
      const [box, card] = await Promise.all([
        facts(page, i).locator("dl").boundingBox(),
        roadmap(page).locator("[data-trail-card]").nth(i).boundingBox(),
      ]);
      const overlaps =
        box!.x < card!.x + card!.width && card!.x < box!.x + box!.width;
      expect(overlaps).toBe(false);
    }
    // Cards alternate sides, so the facts do too.
    const [first, second] = await Promise.all([
      facts(page, 0).locator("dl").boundingBox(),
      facts(page, 1).locator("dl").boundingBox(),
    ]);
    expect(first!.x).toBeGreaterThan(second!.x);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`in ${theme} mode the racecard is the same old-money cream as the win cards`, async ({
      page,
    }) => {
      await page.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await page.reload();
      const background = (locator: ReturnType<Page["locator"]>) =>
        locator.evaluate((el) => getComputedStyle(el).backgroundColor);
      const card = await background(
        roadmap(page).locator("[data-trail-card]").first(),
      );
      expect(await background(facts(page, 0).locator("dl"))).toBe(card);
      expect(card).not.toBe("rgb(255, 255, 255)");
    });
  }

  test("the facts are worded in Arabic on the Arabic page", async ({
    page,
  }) => {
    await page.goto("/ar/achievements");
    const rows = page.locator("[data-trail-facts]").first().locator("dl > div");
    await expect(rows.nth(0)).toHaveText(/الفارس\s*كليفورد لي/);
    await expect(rows.nth(1)).toHaveText(/المسافة\s*7 فيرلنغ/);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the facts stand still", async ({ page }) => {
      await page.goto("/en/achievements");
      await expect(facts(page, 0).locator("> div > div")).toHaveCSS(
        "animation-name",
        "none",
      );
    });
  });
});

test("the header shows three of the owner's win photos beside the title", async ({
  page,
}) => {
  const header = page.locator("main > header");
  await expect(header.getByRole("img")).toHaveCount(3);
  await expect(
    header.getByRole("img", {
      name: /Prix de l'Abbaye de Longchamp 2026 banner/,
    }),
  ).toBeVisible();
  await expect(
    header.getByRole("img", { name: /Vercors and jockey Silvestre De Sousa/ }),
  ).toBeAttached();
  await expect(
    header.getByRole("img", {
      name: /Al Laith and jockey Richard Mullen, in blue, winning at Al Ain/,
    }),
  ).toBeAttached();
  // The large photo is fetched first, as the biggest thing on screen.
  await expect(header.getByRole("img").first()).toHaveAttribute(
    "fetchpriority",
    "high",
  );
});

test("Buraak's Casablanca-Anfa win shows the owner's photo, Morocco's flag and its facts", async ({
  page,
}) => {
  const card = page.locator("#win-buraak");
  await expect(card).toContainText("UAE President Cup · Casablanca-Anfa");
  await expect(card).toContainText("Group 3 · Morocco");
  await expect(card.locator("time")).toHaveAttribute("datetime", "2026-09-19");
  const photo = card.getByRole("img", {
    name: /Buraak and jockey Mohcine Lafram/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("buraak-casablanca-anfa");
  await expect(card.locator('svg rect[fill="#c1272d"]')).toHaveCount(1);
});

test("Laith's Strasbourg win is listed with its official result", async ({
  page,
}) => {
  const card = page.locator("#win-laithStrasbourg");
  await expect(card).toContainText(
    "Prix Alsace Lait (Prix du Rhin) · Strasbourg",
  );
  await expect(card).toContainText("Won by 3 lengths in 1:26.2 over 1,400m");
  await expect(card.locator("time")).toHaveAttribute("datetime", "2026-09-20");
});

test("Laith's Strasbourg win shows the owner's own photo of the race", async ({
  page,
}) => {
  const photo = page.locator("#win-laithStrasbourg").getByRole("img", {
    name: "Laith and jockey Aurélien Lemaitre, in blue, winning on the turf at Strasbourg",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("laith-strasbourg");
});

test("Spareo's Prix Mushrae win is listed as a Group 3 with its official result", async ({
  page,
}) => {
  const card = page.locator("#win-spareo");
  await expect(card).toContainText("Prix Mushrae · Toulouse");
  await expect(card).toContainText("Group 3 · France");
  await expect(card).toContainText(
    "Won by ¾ of a length in 1:43.80 over 1,600m",
  );
  await expect(card).toContainText("Xavier Thomas-Demeaulte");
  await expect(card.locator("time")).toHaveAttribute("datetime", "2026-11-01");
});

test("Spareo's Toulouse win shows the owner's own photo of the race", async ({
  page,
}) => {
  const photo = page.locator("#win-spareo").getByRole("img", {
    name: "Spareo and jockey Guillaume Guedj-Gay, in blue, winning on the turf at Toulouse",
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain("spareo-toulouse");
});

test("Karama Al Leith's Prix du Clos Guiot win is listed as a maiden race with its official result", async ({
  page,
}) => {
  const card = page.locator("#win-karama");
  await expect(card).toContainText("Prix du Clos Guiot · Marseille");
  await expect(card).toContainText("Maiden race · France");
  await expect(card).toContainText(
    "Won by a neck in 1:30.5 over 1,500m on the all-weather track",
  );
  await expect(card).toContainText("Jérôme Reynier");
  await expect(card).toContainText("Antonio Orani");
  await expect(card.locator("time")).toHaveAttribute("datetime", "2026-11-05");
});

test("Karama Al Leith's Marseille win shows the owner's own photo of the race", async ({
  page,
}) => {
  const photo = page.locator("#win-karama").getByRole("img", {
    name: /^Karama Al Leith and jockey Antonio Orani, in blue/,
  });
  await expect(photo).toBeAttached();
  expect(await photo.getAttribute("src")).toContain(
    "karama-al-leith-marseille",
  );
});
