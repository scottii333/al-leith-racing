import { expect, type Page, test } from "@playwright/test";

const openSearch = async (page: Page, name = "Search") => {
  await page.getByRole("button", { name }).click();
  return page.getByRole("dialog");
};

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("the search index is only fetched once search is wanted", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/search/")) requests.push(request.url());
  });
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  expect(requests).toHaveLength(0);
  await openSearch(page);
  await expect
    .poll(() => requests)
    .toEqual([expect.stringMatching(/\/api\/search\/en$/)]);
});

test("before typing, a latest race report opens it on the News page", async ({
  page,
}) => {
  await page.goto("/en/team");
  const dialog = await openSearch(page);
  await dialog
    .getByRole("list", { name: "Latest race reports" })
    .getByRole("link", { name: /Karama Al Leith wins at Marseille/ })
    .click();
  await expect(page).toHaveURL(/\/en\/news#report-karama$/);
});

test("a horse's name finds its race reports and its wins, with the words picked out", async ({
  page,
}) => {
  await page.goto("/en");
  const dialog = await openSearch(page);
  await dialog.getByRole("searchbox").fill("yechance");
  const reports = dialog.getByRole("list", { name: "Race reports" });
  await expect(
    reports.getByRole("link", { name: /Miss Yechance wins at ParisLongchamp/ }),
  ).toBeVisible();
  await expect(reports.getByRole("link")).toHaveCount(5);
  const wins = dialog.getByRole("list", { name: "Wins" });
  await expect(
    wins.getByRole("link", { name: /Prix de l'Abbaye de Longchamp/ }),
  ).toBeVisible();
  await expect(reports.locator("mark").first()).toHaveText("Yechance");
  await expect(dialog.getByRole("status")).toHaveText(/\d+ results/);
});

test("a win opens the Achievements page at its card", async ({ page }) => {
  await page.goto("/en");
  const dialog = await openSearch(page);
  await dialog.getByRole("searchbox").fill("abbaye");
  await dialog
    .getByRole("list", { name: "Wins" })
    .getByRole("link", { name: /Prix de l'Abbaye de Longchamp/ })
    .click();
  await expect(page).toHaveURL(/\/en\/achievements#win-yechance$/);
  await expect(page.locator("#win-yechance")).toBeInViewport();
});

test("a race report opens it on the News page", async ({ page }) => {
  await page.goto("/en/team");
  const dialog = await openSearch(page);
  await dialog.getByRole("searchbox").fill("vercors meydan");
  await dialog
    .getByRole("list", { name: "Race reports" })
    .getByRole("link", { name: /Vercors wins at Meydan/ })
    .click();
  await expect(page).toHaveURL(/\/en\/news#report-vercors$/);
  await expect(page.locator("#report-vercors")).toBeInViewport();
});

test("a trainer opens the Team page at their card, accents optional", async ({
  page,
}) => {
  await page.goto("/en");
  const dialog = await openSearch(page);
  await dialog.getByRole("searchbox").fill("jerome reynier");
  await expect(
    dialog
      .getByRole("list", { name: "Team" })
      .getByRole("link", { name: /Jérôme Reynier/ }),
  ).toBeVisible();

  await dialog.getByRole("searchbox").fill("karl burke");
  await dialog
    .getByRole("list", { name: "Team" })
    .getByRole("link", { name: /Karl Burke/ })
    .click();
  await expect(page).toHaveURL(/\/en\/team#burke$/);
  await expect(page.locator("#burke")).toBeInViewport();
});

// Horses are hidden from search for now; un-skip when they return.
test.skip("a horse from the stable lists opens its trainer on the Team page", async ({
  page,
}) => {
  await page.goto("/en");
  const dialog = await openSearch(page);
  await dialog.getByRole("searchbox").fill("lamar");
  const horse = dialog
    .getByRole("list", { name: "Horses" })
    .getByRole("link", { name: /Lamar/ });
  await expect(horse).toContainText(
    "Trained by Antonio Cintra and Julio Olascoaga",
  );
  await horse.click();
  await expect(page).toHaveURL(/\/en\/team#cintra$/);
});

test("the arrow keys move through the results and Enter opens one", async ({
  page,
}) => {
  await page.goto("/en");
  const dialog = await openSearch(page);
  const box = dialog.getByRole("searchbox");
  await box.fill("burke");
  const results = dialog.locator("[data-search-result]");
  await expect(results.first()).toBeVisible();
  await box.press("ArrowDown");
  await expect(results.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(results.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(box).toBeFocused();
  await box.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page).not.toHaveURL(/^https?:\/\/[^/]+\/$/);
});

test("in Arabic it finds names typed in Arabic or English", async ({
  page,
}) => {
  await page.goto("/ar");
  const dialog = await openSearch(page, "بحث");
  const team = dialog.getByRole("list", { name: "الفريق" });
  await dialog.getByRole("searchbox").fill("كارل");
  await expect(team.getByRole("link", { name: /كارل بيرك/ })).toBeVisible();
  await dialog.getByRole("searchbox").fill("Karl Burke");
  await expect(team.getByRole("link", { name: /كارل بيرك/ })).toBeVisible();
  // Without the hamza: "احمد" finds "أحمد".
  await dialog.getByRole("searchbox").fill("احمد");
  await expect(team.getByRole("link", { name: /أحمد المهيربي/ })).toBeVisible();
  await team.getByRole("link", { name: /أحمد المهيربي/ }).click();
  await expect(page).toHaveURL(/\/ar\/team#mehairbi$/);
});
