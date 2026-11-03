import { expect, type Page, test } from "@playwright/test";

const section = (page: Page, heading: string | RegExp) =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { level: 2, name: heading }) });

test.beforeEach(async ({ page }) => {
  await page.goto("/en/about");
});

test("has one h1, the facts-only lead and the racing manager's quote", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "About Al Leith Racing" }),
  ).toBeVisible();
  await expect(page.getByText(/Libyan-owned racing stable/)).toBeVisible();
  await expect(
    page.getByText(
      /101\+ horses at 13 stables in Libya, the United Arab Emirates/,
    ),
  ).toBeVisible();
  const quote = page
    .locator("figure")
    .filter({ has: page.locator("blockquote") });
  await expect(quote).toContainText("Today is a huge achievement for Libya");
  await expect(quote).toContainText("Dr Ahmed Saleh Ali Al Ansari");
  await expect(page.getByText(/\[Placeholder\]/)).toHaveCount(0);
});

test("Libya comes first among the countries, with Leith Stable and its 50+ horses", async ({
  page,
}) => {
  const countries = section(page, "Horses in four countries");
  await expect(countries.getByRole("heading", { level: 3 })).toHaveText([
    "Libya",
    "United Arab Emirates",
    "United Kingdom",
    "France",
  ]);
  const libya = countries.getByRole("article").first();
  await expect(libya).toContainText("Leith Stable");
  // The numbers count up once on screen.
  await libya.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 100);
  await expect(countries).toContainText("50+", { timeout: 10_000 });
});

test("the country being read stays pinned beside the details and changes as you scroll", async ({
  page,
}) => {
  const countries = section(page, "Horses in four countries");
  const pinned = countries
    .locator('[aria-hidden="true"]')
    .filter({ hasText: "United Arab Emirates" });
  await countries
    .getByRole("heading", { level: 3, name: "United Arab Emirates" })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(pinned.getByText("United Arab Emirates")).toBeVisible();

  await countries
    .getByRole("heading", { level: 3, name: "France" })
    .scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  const panel = countries
    .locator('[aria-hidden="true"] > div')
    .filter({ hasText: "France" });
  await expect(panel).toHaveCSS("opacity", "1");
  const heading = await countries
    .getByRole("heading", { level: 2 })
    .boundingBox();
  expect(heading!.y).toBeGreaterThanOrEqual(0);
});

test("the introduction shows the Prix de l'Abbaye winner's enclosure photo", async ({
  page,
}) => {
  await expect(
    page
      .getByRole("img", {
        name: /Prix de l'Abbaye de Longchamp 2026 banner/,
      })
      .first(),
  ).toBeVisible();
});

test("a marquee scrolls the racecourses the stable competes at", async ({
  page,
}) => {
  const marquee = page.getByRole("region", { name: "Where we compete" });
  await expect(marquee.getByText("MEYDAN (UAE)").first()).toBeVisible();
  await expect(
    marquee.getByText("PARISLONGCHAMP (FRANCE)").first(),
  ).toBeAttached();
});

test("signposts lead to the Team and Achievements pages", async ({ page }) => {
  await page.getByRole("link", { name: "Meet the team" }).click();
  await expect(page).toHaveURL(/\/en\/team$/);
  await page.goto("/en/about");
  await page.getByRole("link", { name: "See every win" }).click();
  await expect(page).toHaveURL(/\/en\/achievements$/);
});

test("the contact button opens the contact page", async ({ page }) => {
  // Without the fade-in, the button is not still moving when it is clicked.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByRole("link", { name: "Contact the stable" }).click();
  await expect(page).toHaveURL(/\/en\/contact$/);
});

test("describes the stable to search engines and AI answers", async ({
  page,
}) => {
  await expect(page).toHaveTitle(/About Al Leith Racing/);
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  expect(description).toContain("101+ horses at 13 stables in 4 countries");
  expect(description).toContain("Dr Ahmed Saleh Ali Al Ansari");
  const graph = JSON.parse(
    (await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()) ?? "{}",
  )["@graph"] as { "@type": string; name?: string }[];
  expect(graph.map((item) => item["@type"])).toEqual([
    "AboutPage",
    "SportsOrganization",
    "BreadcrumbList",
  ]);
  expect(graph[1].name).toBe("Al Leith Racing");
});

test("works in Arabic, right to left, with the brand name kept", async ({
  page,
}) => {
  await page.goto("/ar/about");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(
    page.getByRole("heading", { level: 1, name: "عن Al Leith Racing" }),
  ).toBeVisible();
  await expect(
    section(page, "خيول في أربع دول").getByRole("article"),
  ).toHaveCount(4);
});

test("says who the stable is, with its numbers", async ({ page }) => {
  const identity = section(
    page,
    "A Libyan-owned stable, racing under two names",
  );
  const facts = identity.locator("dl").first();
  await expect(facts).toContainText("Libyan-owned");
  await expect(facts).toContainText(
    "Al Leith Racing in the UAE · Al Leith Racing Club in Europe",
  );
  await expect(facts).toContainText("Dr Mustafa Bousaif");
  await expect(
    identity.getByRole("img", { name: /Al Leith Racing crest/ }),
  ).toBeVisible();
  const stats = identity.locator("dl").last();
  await stats.scrollIntoViewIfNeeded();
  for (const [value, label] of [
    ["4", "Countries"],
    ["101+", "Horses"],
    ["13", "Stables"],
    ["23", "Wins since July 2025"],
    ["1", "Group 1 win"],
  ]) {
    await expect(
      stats.locator("div").filter({ hasText: label }).locator("dd"),
    ).toHaveText(value, { timeout: 5000 });
  }
});

test("says what the stable does, each part leading to its page", async ({
  page,
}) => {
  const work = section(page, "What the stable does");
  await expect(work.getByRole("heading", { level: 3 })).toHaveText([
    "Thoroughbred racing",
    "Purebred Arabian racing",
    "Horses in four countries",
    "Show jumping",
  ]);
  await expect(work).toContainText("101+ horses at 13 stables");
  await expect(
    work.getByRole("link", { name: "See the Abu Dhabi win" }),
  ).toHaveAttribute("href", "/en/achievements#win-alLaith");
  await work.getByRole("link", { name: "View Leith Jumping" }).click();
  await expect(page).toHaveURL(/\/en\/leith-jumping$/);
});

test("lists the milestones oldest first, each opening its win", async ({
  page,
}) => {
  const milestones = section(page, "Milestones");
  const items = milestones.getByRole("listitem");
  await expect(items).toHaveCount(8);
  const dates = await items
    .locator("time")
    .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")!));
  expect([...dates].sort()).toEqual(dates);
  await expect(items.first()).toContainText("First win in the colours");
  await expect(items.last()).toContainText("A Group 3 at Toulouse");
  await milestones
    .getByRole("link", { name: "A Group 1 at ParisLongchamp" })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-yechance$/);
});

test("work with the stable: each subject opens the contact form with it chosen", async ({
  page,
}) => {
  const enquiries = section(page, "Work with the stable");
  await expect(enquiries.getByRole("link")).toHaveText([
    "Buying or investing in a horse",
    "Training and horse care",
    "Visiting the stables",
    "Partnership or sponsorship",
    "Media and press",
  ]);
  await expect(enquiries).toContainText(
    "Nothing on this site is an offer to sell, or an invitation to invest in, any horse or business.",
  );
  await enquiries
    .getByRole("link", { name: "Partnership or sponsorship" })
    .click();
  await expect(page).toHaveURL(/\/en\/contact\?topic=partnership$/);
  await expect(
    page
      .getByRole("region", { name: "Send us a message" })
      .getByRole("combobox", { name: /Concern/ }),
  ).toContainText("Partnership or sponsorship");
});

test("the new sections are in Arabic on the Arabic page", async ({ page }) => {
  await page.goto("/ar/about");
  for (const heading of [
    "إسطبل مملوك لليبيين يتسابق باسمين",
    "ما يقوم به الإسطبل",
    "محطات",
    "العمل مع الإسطبل",
  ]) {
    await expect(
      page.getByRole("heading", { level: 2, name: heading }),
    ).toBeAttached();
  }
  await expect(
    section(page, "العمل مع الإسطبل").getByRole("link").first(),
  ).toHaveAttribute("href", "/ar/contact?topic=buying");
});

test("every new section has the owner's photos, not just text", async ({
  page,
}) => {
  await expect(
    section(page, "A Libyan-owned stable, racing under two names").getByRole(
      "img",
      { name: /trophy plates at the presentation at Abu Dhabi/ },
    ),
  ).toBeAttached();
  const work = section(page, "What the stable does");
  await expect(work.getByRole("img")).toHaveCount(4);
  await expect(
    work.getByRole("img", {
      name: /chestnut racehorse and its jockey in blue silks and a blue helmet/,
    }),
  ).toBeAttached();
  await expect(
    work.getByRole("img", { name: /banner with the Libyan emblem/ }),
  ).toBeAttached();
  await expect(section(page, "Milestones").getByRole("img")).toHaveCount(8);
  await expect(
    section(page, "Work with the stable").getByRole("img", {
      name: /chestnut racehorse and its jockey galloping/,
    }),
  ).toBeAttached();
});
