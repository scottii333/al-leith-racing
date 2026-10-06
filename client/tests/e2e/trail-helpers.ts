import type { Locator } from "@playwright/test";

/**
 * How far down the solid path is drawn, how far down the knight is, and where
 * the path starts — all in the roadmap's own coordinates. The solid path is
 * clipped at the knight's height, so `drawnTo` must equal `knightY`.
 */
export function solidPath(solid: Locator, knightSelector: string) {
  return {
    /** Pixels of the path that are solid (0 before the knight sets off). */
    async visible() {
      return solid.evaluate((el) => {
        const id = el.getAttribute("clip-path")!.slice(5, -1);
        const rect = document.getElementById(id)!.querySelector("rect")!;
        const start = (el as SVGPathElement).getPointAtLength(0).y;
        return Math.max(0, parseFloat(rect.getAttribute("height")!) - start);
      });
    },
    /**
     * Height the solid path is cut at, minus the knight's centre (0 = exactly
     * at the knight). Both are read in the same instant, so it is right even
     * while the knight is still gliding.
     */
    async gapToKnight() {
      return solid.evaluate((el, knightSelector) => {
        const id = el.getAttribute("clip-path")!.slice(5, -1);
        const drawnTo = parseFloat(
          document
            .getElementById(id)!
            .querySelector("rect")!
            .getAttribute("height")!,
        );
        const knight = document.querySelector<HTMLElement>(knightSelector)!;
        // The knight's own translate(x, y) — the computed transform also folds in the
        // rotation's origin, which would shift it.
        const moved = /translate\([^,]+,\s*(-?[\d.]+)px\)/.exec(
          knight.style.transform,
        );
        const knightY = parseFloat(moved![1]) + knight.offsetHeight / 2;
        return drawnTo - knightY;
      }, knightSelector);
    },
  };
}
