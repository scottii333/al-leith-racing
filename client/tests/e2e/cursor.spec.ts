import { expect, test } from "@playwright/test";

// Everything clickable shows the pointing-hand cursor, and nothing invisible
// sits on top of it (which would swallow the pointer).

for (const url of [
  "/en",
  "/ar",
  "/en/about",
  "/en/team",
  "/en/achievements",
  "/en/calendar",
  "/en/news",
  "/en/contact",
]) {
  test(`every link and button shows the pointer cursor (${url})`, async ({
    page,
  }) => {
    await page.goto(url);
    const result = await page.evaluate(() => {
      const clickable = Array.from(
        document.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), [role="button"], select, summary',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      const noPointer = clickable
        .filter((el) => getComputedStyle(el).cursor !== "pointer")
        .map((el) => el.outerHTML.slice(0, 100));
      const covered = clickable
        .filter((el) => {
          const box = el.getBoundingClientRect();
          if (box.top < 0 || box.bottom > window.innerHeight) return false;
          const x = box.left + box.width / 2;
          const y = box.top + box.height / 2;
          // A card cut off by a sideways-scrolling row can't be clicked there,
          // so whatever shows through at that point isn't covering it.
          for (let a = el.parentElement; a; a = a.parentElement) {
            const style = getComputedStyle(a);
            if (
              /auto|scroll|hidden|clip/.test(style.overflowX + style.overflowY)
            ) {
              const clip = a.getBoundingClientRect();
              if (
                x < clip.left ||
                x > clip.right ||
                y < clip.top ||
                y > clip.bottom
              ) {
                return false;
              }
            }
          }
          const top = document.elementFromPoint(x, y);
          return top !== null && !el.contains(top);
        })
        .map((el) => el.outerHTML.slice(0, 100));
      return { count: clickable.length, noPointer, covered };
    });
    expect(result.count).toBeGreaterThan(10);
    expect(result.noPointer).toEqual([]);
    expect(result.covered).toEqual([]);
  });
}

test("the pointer cursor is still there after moving between pages", async ({
  page,
}) => {
  await page.goto("/en");
  const nav = page.getByRole("banner").getByRole("navigation").first();
  await nav.getByRole("link", { name: "Team", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/team$/);
  const link = nav.getByRole("link", { name: "About", exact: true });
  await link.hover();
  await expect(link).toHaveCSS("cursor", "pointer");
  const box = (await link.boundingBox())!;
  const onTop = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent,
    [box.x + box.width / 2, box.y + box.height / 2],
  );
  expect(onTop).toContain("About");
});
