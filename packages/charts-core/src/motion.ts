/**
 * Whether the reader has asked for less motion.
 *
 * Read when a chart mounts or updates, not cached, so a setting changed while
 * the page is open applies to the next redraw. With reduced motion every
 * transition runs in zero time: data still changes, it just does not slide.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
