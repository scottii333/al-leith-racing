/**
 * Glides to the top of the page (instantly if the visitor prefers reduced
 * motion). It checks again a moment later, because a menu that is still
 * closing can hold the page still when the first attempt is made.
 */
export function scrollToTop() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = () =>
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  go();
  window.setTimeout(() => {
    if (window.scrollY > 4) go();
  }, 450);
}
