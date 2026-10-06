const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Brand colours, read from the theme tokens in globals.css. */
const TOKENS = [
  "--navy-700",
  "--navy-500",
  "--olive-500",
  "--red-600",
  "--beige-200",
];

/**
 * A short burst of confetti in the brand colours, fired from both sides of the
 * screen. `canvas-confetti` is dynamically imported so it only loads when a
 * visitor actually succeeds. Nothing happens with reduced motion.
 */
export async function celebrate() {
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
  const { default: confetti } = await import("canvas-confetti");

  const styles = getComputedStyle(document.documentElement);
  const colors = TOKENS.map((token) =>
    styles.getPropertyValue(token).trim(),
  ).filter(Boolean);
  const shared = {
    particleCount: 70,
    spread: 65,
    startVelocity: 55,
    ticks: 220,
    colors,
    zIndex: 60,
  };

  confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.75 } });
  confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.75 } });
}
