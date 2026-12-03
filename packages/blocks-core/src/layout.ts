/**
 * The numbers the block stylesheets are written against.
 *
 * Blocks lay out against their container, never the viewport: a Section is a
 * `block-section` size container and every Container (a Section's inner column
 * included) is a `block-content` one. So a block in a 390px preview frame or a
 * 340px card takes its narrow layout whatever the window's width, and the CSS
 * is `@container`, not `@media`, throughout.
 */

/**
 * The container widths at which block layouts step up. Every `@container`
 * query in `styles/` uses one of these, and a test holds it to that.
 */
export const BLOCK_BREAKPOINTS = {
  sm: "30rem",
  md: "45rem",
  lg: "60rem",
} as const;

export type BlockBreakpoint = keyof typeof BLOCK_BREAKPOINTS;

/** The widest a Container's content gets, per `width`. */
export const BLOCK_WIDTHS = {
  sm: "40rem",
  md: "60rem",
  lg: "72.5rem",
  full: "none",
} as const;

/** How wide a Container's content may get; `full` has no limit. */
export type BlockWidth = keyof typeof BLOCK_WIDTHS;

/**
 * A section's surface. `inverse` takes the page's other mode through the
 * `data-tone="inverse"` rules every theme stylesheet carries, so the section
 * and everything in it switch colours without a prop on any child.
 */
export type BlockTone = "default" | "subtle" | "inverse";

/** How a block's heading and content line up. */
export type BlockAlign = "start" | "center";

/** A section's vertical padding. Each step grows from the `md` breakpoint. */
export type BlockPadding = "none" | "sm" | "md" | "lg";

/** How many columns a Grid reaches at its widest. */
export type BlockGridColumns = 1 | 2 | 3 | 4;

/** The space between Grid cells. */
export type BlockGridGap = "md" | "lg";

/**
 * Where a split block's media sits: after the text (`end`) or before it
 * (`start`) once there is room for two columns, or above it at every width
 * (`top`).
 */
export type BlockMediaPosition = "start" | "end" | "top";
