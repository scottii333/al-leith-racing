import { expect, test } from "@playwright/test";

import { upcomingRaceDays } from "./upcoming-race-days";

test.beforeEach(async ({ page }) => {
  await page.goto("/en/calendar");
});

test("has one h1 and a lead with the confirmed totals", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Race calendar" }),
  ).toBeVisible();
  await expect(
    page
      .getByText(
        /17 wins at 13 racecourses in the UAE, the UK, France and Morocco/,
      )
      .first(),
  ).toBeVisible();
});

test("a marquee scrolls every race day with its racecourse", async ({
  page,
}) => {
  const marquee = page.getByRole("region", { name: "Race days" });
  await expect(
    marquee.getByText("1 Nov 2026 · Toulouse").first(),
  ).toBeVisible();
  await expect(
    marquee.locator("ul").first().locator("li:not([aria-hidden])"),
  ).toHaveCount(17);
});

test("has no season-at-a-glance strip", async ({ page }) => {
  await expect(
    page.getByRole("heading", { name: "The season at a glance" }),
  ).toHaveCount(0);
});

test("previous events are grouped by month, newest first, each marked Won with a report link", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Previous events" }),
  ).toBeVisible();
  const months = page.locator('section[id^="month-"]');
  await expect(months).toHaveCount(9);
  await expect(months.first().getByRole("heading", { level: 3 })).toHaveText(
    "November",
  );
  const days = page.locator('li[id^="day-"]');
  await expect(days).toHaveCount(17);
  const abbaye = page.locator("#day-yechance");
  await expect(abbaye.getByRole("heading", { level: 4 })).toHaveText(
    "Prix de l'Abbaye de Longchamp",
  );
  await expect(abbaye).toContainText("Miss Yechance");
  await expect(abbaye).toContainText("Won");
  await expect(abbaye.locator("time")).toHaveAttribute(
    "datetime",
    "2026-10-04",
  );
  const dates = await days
    .locator("time")
    .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")!));
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("a race report link opens that report on the News page", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page
    .getByRole("link", { name: "Race report on Vercors at Meydan" })
    .click();
  await expect(page).toHaveURL(/\/en\/news#report-vercors$/);
});

test("shows the homepage's upcoming races calendar, then ends with the contact block", async ({
  page,
}) => {
  await expect(
    page.getByRole("heading", { level: 2, name: "Upcoming runs" }),
  ).toHaveCount(0);
  const upcoming = page.locator("section").filter({
    has: page.getByRole("heading", { level: 2, name: "Upcoming races" }),
  });
  await expect(upcoming).toHaveCount(1);
  const chips = upcoming.getByRole("list").first().getByRole("button");
  const upcomingDays = upcomingRaceDays();
  await expect(chips).toHaveCount(upcomingDays.length);
  if (upcomingDays.length > 0) {
    await expect(chips.first()).toContainText(upcomingDays[0].card);
  }
  await expect(
    upcoming.getByRole("button", { name: "Next month" }),
  ).toBeVisible();
  // No "View race calendar" link back to the page you're already on.
  await expect(
    upcoming.getByRole("link", { name: "View race calendar" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 2, name: "Talk to the stable" }),
  ).toBeAttached();
});

test("describes only the upcoming races to search engines, never the past wins", async ({
  page,
}) => {
  await expect(page).toHaveTitle(
    "Race calendar: upcoming UAE races | Al Leith Racing",
  );
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"];
  expect(graph[0]["@type"]).toBe("CollectionPage");
  expect(graph[1]["@type"]).toBe("BreadcrumbList");

  // The races on the page are built on the same day as the page, so none of
  // them has been run yet.
  const today = new Date().toISOString().slice(0, 10);
  const events = (graph[0].mainEntity?.itemListElement ?? []).map(
    (entry: { item: Record<string, unknown> }) => entry.item,
  );
  for (const event of events) {
    expect(event["@type"]).toBe("SportsEvent");
    expect(String(event.startDate) >= today).toBe(true);
    expect(event.endDate).toBe(event.startDate);
    expect(event.eventStatus).toBe("https://schema.org/EventScheduled");
    expect(
      (event.location as { address: { addressCountry: string } }).address
        .addressCountry,
    ).toBe("AE");
    // Google asks for a picture and an organiser: the owner's photo from the
    // racecourse, and the racecourse that holds the race day.
    expect(event.image).toMatch(/^https?:\/\/.+\.(jpe?g|png|webp)$/);
    expect(event.organizer).toEqual({
      "@type": "Organization",
      name: (event.location as { name: string }).name,
    });
    // The wins belong to the Achievements page: no horse is named here.
    expect(event.performer).toBeUndefined();
  }
  const names = events.map((event: { name: string }) => event.name);
  expect(names).not.toContain("Azizi Riviera");
});

test("works in Arabic, right to left", async ({ page }) => {
  await page.goto("/ar/calendar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "تقويم السباقات" }),
  ).toBeVisible();
  await expect(page.locator('li[id^="day-"]')).toHaveCount(17);
  await expect(
    page.getByRole("heading", { level: 2, name: "الفعاليات السابقة" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "السباقات القادمة" }),
  ).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("every race day and season mark is shown straight away", async ({
    page,
  }) => {
    await page.goto("/en/calendar");
    await expect(page.locator("main [data-reveal]")).toHaveCount(0);
  });
});
