import { expect, type Page, test } from "@playwright/test";

// Every page, in both languages, at the smallest phone (320px), a phone, tablet and desktop widths: nothing
// sticks out sideways, the fixed header never covers the page's heading, and
// no two pieces of text sit on top of each other.
const PAGES = [
  "",
  "/about",
  "/team",
  "/leith-jumping",
  "/achievements",
  "/calendar",
  "/news",
  "/contact",
  "/terms",
  "/privacy",
  "/cookies",
  "/delete-account",
];

const WIDTHS = [
  { name: "smallest phone", width: 320, height: 640 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet portrait", width: 768, height: 1024 },
  { name: "tablet landscape", width: 1024, height: 768 },
  { name: "desktop", width: 1440, height: 900 },
];

/** Text boxes that overlap another text box (decoration, hidden copies and floating buttons aside). */
function overlappingText(page: Page) {
  return page.evaluate(() => {
    const SKIP =
      "[aria-hidden='true'], .sr-only, header, footer [data-sr], #starting-gate, [data-whatsapp], [role='dialog'], [role='region'][aria-label] ul ~ ul";
    const visible = (el: Element) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (
          style.visibility === "hidden" ||
          style.display === "none" ||
          Number(style.opacity) === 0
        )
          return false;
        // Screen-reader-only (including variants like lg:sr-only): a clipped 1px box.
        const box = node.getBoundingClientRect();
        if (style.overflow === "hidden" && box.width <= 1 && box.height <= 1)
          return false;
      }
      return true;
    };
    const boxes = Array.from(
      document.querySelectorAll(
        "main h1, main h2, main h3, main h4, main p, main dt, main dd, main time, main a, main button, main label",
      ),
    )
      .filter((el) => !el.closest(SKIP))
      // Marquees repeat their text on purpose and scroll it out of view.
      .filter((el) => !el.closest("[class*='animate-[marquee']"))
      .filter((el) => (el.textContent ?? "").trim().length > 0 && visible(el))
      .map((el) => {
        // The box of the visible text itself — not its padding, and not
        // screen-reader-only words tucked inside it.
        let left = Infinity,
          top = Infinity,
          right = -Infinity,
          bottom = -Infinity;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent?.trim()) continue;
          if (node.parentElement?.closest(".sr-only, [aria-hidden='true']"))
            continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of Array.from(range.getClientRects())) {
            if (rect.width === 0 || rect.height === 0) continue;
            left = Math.min(left, rect.left);
            top = Math.min(top, rect.top);
            right = Math.max(right, rect.right);
            bottom = Math.max(bottom, rect.bottom);
          }
        }
        return {
          el,
          r: {
            left,
            top,
            right,
            bottom,
            width: right - left,
            height: bottom - top,
          },
        };
      })
      .filter(
        ({ r }) => Number.isFinite(r.width) && r.width > 0 && r.height > 0,
      );

    const found: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (w <= 2 || h <= 2) continue;
        const smaller = Math.min(
          a.r.width * a.r.height,
          b.r.width * b.r.height,
        );
        if ((w * h) / smaller > 0.15) {
          const label = (el: Element) =>
            `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 40)}"`;
          found.push(`${label(a.el)} overlaps ${label(b.el)}`);
        }
      }
    }
    return found;
  });
}

test.use({ reducedMotion: "reduce" });

for (const locale of ["en", "ar"]) {
  for (const path of PAGES) {
    test(`/${locale}${path} fits and nothing overlaps at every width`, async ({
      browser,
      storageState,
    }) => {
      test.setTimeout(120_000);
      for (const size of WIDTHS) {
        // A fresh tab per width, the way a visitor on that device opens the page.
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          reducedMotion: "reduce",
          storageState,
          baseURL: test.info().project.use.baseURL,
        });
        const page = await context.newPage();
        // The starting gate only plays once per visit; skip it here.
        await page.addInitScript(() =>
          sessionStorage.setItem("alr-gate-shown", "1"),
        );
        await page.goto(`/${locale}${path}`);
        await expect(page.locator("#starting-gate")).toBeHidden();

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, `${size.name}: sideways scroll`).toBeLessThanOrEqual(
          1,
        );

        const covered = await page.evaluate(() => {
          const header = document.querySelector("header");
          const h1 = document.querySelector("main h1");
          if (!header || !h1) return 0;
          return (
            header.getBoundingClientRect().bottom -
            h1.getBoundingClientRect().top
          );
        });
        expect(
          covered,
          `${size.name}: the header covers the page heading`,
        ).toBeLessThanOrEqual(0);

        expect(await overlappingText(page), size.name).toEqual([]);
        await context.close();
      }
    });
  }
}
