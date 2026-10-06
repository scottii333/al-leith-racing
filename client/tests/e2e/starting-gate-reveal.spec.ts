import { expect, test, type Page } from "@playwright/test";

const GATE = "#starting-gate";

async function freezeGateAt(page: Page, ms: number) {
  await page.evaluate(
    ({ selector, t }) => {
      const root = document.querySelector(selector);
      if (!root) return;
      for (const el of [root, ...root.querySelectorAll("*")]) {
        for (const anim of el.getAnimations()) {
          anim.pause();
          anim.currentTime = t;
        }
      }
    },
    { selector: GATE, t: ms },
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/en");
});

test("covers the viewport with the brand logo on first visit", async ({
  page,
}) => {
  await freezeGateAt(page, 300);
  const gate = page.locator(GATE);
  await expect(gate).toHaveCSS("position", "fixed");
  await expect(gate).toHaveCSS("visibility", "visible");

  const box = await gate.boundingBox();
  const viewport = page.viewportSize();
  expect(box?.width).toBe(viewport?.width);
  expect(box?.height).toBe(viewport?.height);

  await expect(gate.locator("img")).toBeVisible();
});

test("is hidden from assistive tech and never intercepts clicks", async ({
  page,
}) => {
  const gate = page.locator(GATE);
  await expect(gate).toHaveAttribute("aria-hidden", "true");
  await expect(gate).toHaveCSS("pointer-events", "none");
});

test("real content underneath is interactive immediately, gate or not", async ({
  page,
}) => {
  await page
    .getByRole("region", { name: "Featured" })
    .getByRole("link", { name: "View race calendar" })
    .click();
  await expect(page).toHaveURL(/\/en\/calendar$/);
});

test("slides open and disappears after its hold", async ({ page }) => {
  await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden", {
    timeout: 2_000,
  });
});

test("does not replay on a repeat visit in the same session", async ({
  page,
}) => {
  await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden", {
    timeout: 2_000,
  });

  await page.reload();
  // The inline skip-script hides it synchronously before paint on a repeat
  // visit, so it never even starts the animation.
  await expect(page.locator(GATE)).toHaveCSS("display", "none");
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("fades out instead of sliding, then disappears", async ({ page }) => {
    // No extra goto here: the shared beforeEach already navigated once under
    // this reduced-motion context, and a second same-session visit would
    // trip the skip-script's display:none path before any animation runs.
    const leftPanel = page.locator(".starting-gate__panel--left");

    await freezeGateAt(page, 1350);
    await expect(leftPanel).toHaveCSS("transform", "none");
    await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden");
  });
});

test("plays again after switching language", async ({ page }) => {
  await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden", {
    timeout: 2_000,
  });
  await page.getByRole("banner").getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.locator(GATE)).not.toHaveCSS("display", "none");
  await freezeGateAt(page, 300);
  await expect(page.locator(GATE)).toHaveCSS("visibility", "visible");
});

// The gate is "closed" (visible) for the first stretch of its 1.3 s, then hidden.
const expectGateCloses = (page: Page) =>
  expect(page.locator(GATE)).toHaveCSS("visibility", "visible");
const expectGateDone = (page: Page) =>
  expect(page.locator(GATE)).toHaveCSS("visibility", "hidden", {
    timeout: 3_000,
  });

test("plays again on every move to another page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expectGateDone(page);

  // A menu link.
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "About" })
    .click();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expectGateCloses(page);
  await expectGateDone(page);

  // A footer link.
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Contact Us" })
    .click();
  await expect(page).toHaveURL(/\/en\/contact$/);
  await expectGateCloses(page);
  await expectGateDone(page);

  // The browser's back button.
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/about$/);
  await expectGateCloses(page);
});

test("search results open their page behind the gate too", async ({ page }) => {
  await expectGateDone(page);
  await page.getByRole("button", { name: "Search" }).click();
  await page
    .getByRole("dialog")
    .getByRole("list", { name: "Latest race reports" })
    .getByRole("link")
    .first()
    .click();
  await expect(page).toHaveURL(/\/en\/news#report-yechance$/);
  await expectGateCloses(page);
});

test("a jump to a spot on the same page does not replay it", async ({
  page,
}) => {
  await expectGateDone(page);
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "News" })
    .click();
  await expect(page).toHaveURL(/\/en\/news$/);
  await expectGateDone(page);
  await page.evaluate(() => {
    window.location.hash = "report-vercors";
  });
  await page.waitForTimeout(400);
  await expect(page.locator(GATE)).toHaveCSS("visibility", "hidden");
});
