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
 * query in `styles/` uses one of these, and so does Container's gutter, which
 * steps at md on the width of the box it sits in. Tests hold both to that.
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
 * and everything in it switch colours without a prop on any child. `none`
 * paints no surface, so the section sits on whatever the page paints behind
 * it: its own background colour, an image or a pattern.
 */
export type BlockTone = "default" | "subtle" | "inverse" | "none";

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

/**
 * How a FeatureGrid draws its items: text on the section (`plain`), each in a
 * Card (`cards`), or Cards of different sizes (`bento`).
 */
export type BlockFeatureVariant = "plain" | "cards" | "bento";

/**
 * How far a bento item stretches: across 2 to 4 columns, and down 2 rows. A
 * span is clamped to the grid's columns, and only takes effect where the grid
 * has room for it (see `featureSpanClass`).
 */
export interface BlockFeatureSpan {
  columns?: 2 | 3 | 4;
  rows?: 2;
}

/**
 * How a Footer lays out its links: columns under headings beside the brand
 * (`columns`), one row of links above a legal row (`simple`), or everything on
 * one row (`inline`).
 */
export type BlockFooterVariant = "simple" | "columns" | "inline";

/**
 * Where a HeaderNav folds its links behind a menu button: below the md (45rem)
 * or lg (60rem) breakpoint of the bar's width.
 */
export type BlockHeaderNavCollapse = "md" | "lg";
