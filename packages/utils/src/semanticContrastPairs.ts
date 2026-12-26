/**
 * Which semantic colours are read against which, and how much contrast each
 * pair has to hold: at standard contrast (WCAG AA) and at high contrast (AAA
 * for text, more for boundaries).
 *
 * One table, two readers: the high-contrast pass in `semanticResolve.ts` walks
 * colours until every `high` floor holds, and `semanticContrast.test.ts` checks
 * both floors across every brand, neutral and tint strength. A pair added here
 * is enforced in both places at once.
 */

/** The three page surfaces text is drawn on. */
export const SURFACE_BEDS = [
  "--color-surface-base",
  "--color-surface-primary",
  "--color-surface-secondary",
] as const;

export interface ContrastPair {
  /** The colour drawn on top: text, an icon, a border, a label. */
  fg: string;
  /** What it is drawn on. The pair holds against the hardest of them. */
  bgs: readonly string[];
  /** The floor at standard contrast; `null` when only high contrast enforces one. */
  standard: number | null;
  /** The floor at high contrast; `null` when high contrast doesn't move the pair. */
  high: number | null;
  /**
   * What the high-contrast pass moves to reach `high`:
   * - `fg`: the foreground, further from its backgrounds;
   * - `bg`: the backgrounds, away from the foreground (fills under a label);
   * - `derived`: a dedicated walk in `semanticResolve.ts`, which also keeps the
   *   pair's states in order (the primary fills, the link, the outline fills).
   */
  walk: "fg" | "bg" | "derived";
}

const AA = 4.5;
const AAA = 7;
const NON_TEXT = 3;

const status = ["success", "info", "info-secondary", "caution", "warning", "error"] as const;
/** The statuses a solid Tag comes in; warning has none. */
const solid = ["success", "info", "info-secondary", "caution", "error"] as const;

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  // Body text, on the hardest of the three surfaces: `surface-secondary` in both
  // modes, the muted fill under code blocks, table headers and Kbd.
  { fg: "--color-content-primary", bgs: SURFACE_BEDS, standard: AA, high: AAA, walk: "fg" },
  { fg: "--color-content-secondary", bgs: SURFACE_BEDS, standard: AA, high: AAA, walk: "fg" },
  { fg: "--color-content-tertiary", bgs: SURFACE_BEDS, standard: AA, high: AAA, walk: "fg" },
  { fg: "--color-content-placeholder", bgs: SURFACE_BEDS, standard: AA, high: AAA, walk: "fg" },
  // The outline button at rest: label and border in this color on the surface.
  {
    fg: "--color-interactive-tertiary-default",
    bgs: SURFACE_BEDS,
    standard: AA,
    high: AAA,
    walk: "derived",
  },
  // The outline button on hover and press: these two are FILLS, with
  // `--color-content-light` drawn on them (Button.css). They used to be checked
  // as text on the surfaces instead, which is how utils 4.0.0 walked them
  // lighter in dark mode and left every dark brand failing, down to 1.22:1.
  {
    fg: "--color-content-light",
    bgs: ["--color-interactive-tertiary-hover", "--color-interactive-tertiary-active"],
    standard: AA,
    high: AAA,
    walk: "derived",
  },
  // The label on every primary fill: Button, Toggle, Pagination, Chip, the
  // date pickers, and the selected Navigation item, SegmentedControl pill and
  // current Steps indicator.
  {
    fg: "--color-interactive-contents",
    bgs: [
      "--color-interactive-primary-default",
      "--color-interactive-primary-hover",
      "--color-interactive-primary-active",
    ],
    standard: AA,
    high: AAA,
    walk: "derived",
  },
  // The destructive button: a light label on a crimson fill that never follows
  // the brand (Button.css).
  {
    fg: "--color-content-light",
    bgs: [
      "--color-interactive-destructive-default",
      "--color-interactive-destructive-hover",
      "--color-interactive-destructive-active",
    ],
    standard: null,
    high: AAA,
    walk: "bg",
  },
  { fg: "--color-interactive-focus", bgs: SURFACE_BEDS, standard: NON_TEXT, high: AA, walk: "fg" },
  // Charts. Slot 1 is every single-series chart's colour, so it holds the 3:1
  // a graphic needs on its own; slots 2-8 lean on the legend and the table view
  // for relief (chartPalette.test.ts). Slot 1 is the brand, walked to 3:1 when
  // the primary button's step falls short, and the branded palette's first
  // shade is the same colour. "Other" follows the neutral, so it is checked
  // across every neutral.
  { fg: "--color-chart-1", bgs: SURFACE_BEDS, standard: NON_TEXT, high: AA, walk: "fg" },
  { fg: "--color-chart-brand-1", bgs: SURFACE_BEDS, standard: NON_TEXT, high: AA, walk: "fg" },
  { fg: "--color-chart-other", bgs: SURFACE_BEDS, standard: NON_TEXT, high: AA, walk: "fg" },

  // Error text and the destructive ghost label (Menu's destructive item, the
  // ghost destructive Button and Chip) are text on the surfaces like any other.
  // Left to the design, both fell under 4.5:1 in dark mode.
  { fg: "--color-status-error-message", bgs: SURFACE_BEDS, standard: AA, high: AAA, walk: "fg" },
  {
    fg: "--color-interactive-destructive-default-ghost",
    bgs: SURFACE_BEDS,
    standard: AA,
    high: AAA,
    walk: "fg",
  },

  // ── High contrast only ──
  // Text-like colours the standard map leaves to the design: status text on
  // its tinted fill.
  ...status.map(
    (s): ContrastPair => ({
      fg: `--color-status-${s}-content`,
      bgs: [`--color-status-${s}-bg`],
      standard: null,
      high: AAA,
      walk: "fg",
    }),
  ),
  // The solid status fills under a solid Tag's light label (Tag.css). Each is
  // its own token because the status colour beside it walks the other way: on
  // a dark page high contrast lightens `--color-status-*` for its 3:1 below,
  // and the label on it fell to 4.07:1. Standard contrast leaves these to the
  // design: light mode's success, caution and info-secondary fills are a known
  // gap there (Tag.css), and dark mode's are held to 4.5:1 in
  // semanticContrast.test.ts.
  ...solid.map(
    (s): ContrastPair => ({
      fg: "--color-content-light",
      bgs: [`--color-status-${s}-solid`],
      standard: null,
      high: AAA,
      walk: "bg",
    }),
  ),
  // Boundaries. `--color-border-primary` draws decorative dividers (cards, tabs,
  // menus) at ~1.3–1.5:1, and WCAG 1.4.11 only requires 3:1 for a boundary that
  // is the sole way to identify a control, so standard contrast leaves it
  // alone (decided 2026-09-25). High contrast makes every boundary visible.
  { fg: "--color-border-data-entry", bgs: SURFACE_BEDS, standard: null, high: AA, walk: "fg" },
  { fg: "--color-chart-axis", bgs: SURFACE_BEDS, standard: null, high: AA, walk: "fg" },
  { fg: "--color-border-primary", bgs: SURFACE_BEDS, standard: null, high: NON_TEXT, walk: "fg" },
  {
    fg: "--color-border-secondary",
    bgs: SURFACE_BEDS,
    standard: null,
    high: NON_TEXT,
    walk: "fg",
  },
  { fg: "--color-chart-grid", bgs: SURFACE_BEDS, standard: null, high: NON_TEXT, walk: "fg" },
  { fg: "--color-chart-brand", bgs: SURFACE_BEDS, standard: null, high: NON_TEXT, walk: "fg" },
  // Status indicators: the dot, icon or bar that carries a status by colour.
  ...status.map(
    (s): ContrastPair => ({
      fg: `--color-status-${s}`,
      bgs: SURFACE_BEDS,
      standard: null,
      high: NON_TEXT,
      walk: "fg",
    }),
  ),
];
