import type { ChartFrameKind, ChartLegendShape, ChartView } from "./types.js";

/**
 * The frame every chart renders around its plot, as a class contract.
 *
 * Each adapter writes this markup in its own template, and the parity gate
 * compares the four, so the class names live here once:
 *
 * ```html
 * <figure class="chart chart--line" data-view="chart">
 *   <figcaption class="chart__caption">
 *     <span class="chart__label">…</span>
 *     <span class="chart__description">…</span>
 *   </figcaption>
 *   <div class="chart__controls">
 *     <ul class="chart__legend" aria-label="Series">
 *       <li><button class="chart__legend-item" aria-pressed="true">
 *         <span class="chart__key chart__key--line"></span>
 *         <span class="chart__legend-label">Revenue</span>
 *       </button></li>
 *     </ul>
 *     <button class="chart__view-toggle" aria-pressed="false">Table</button>
 *   </div>
 *   <div class="chart__plot" aria-hidden="true"></div>   ← mountChart draws here
 *   <div class="chart__table-wrap"><table class="chart__table">…</table></div>
 * </figure>
 * ```
 *
 * The plot is `aria-hidden` and empty until mount. The caption names the
 * figure; the table, visually hidden until the toggle shows it, is what a
 * screen reader reads.
 */
export const CHART_CLASS = {
  caption: "chart__caption",
  label: "chart__label",
  description: "chart__description",
  /** Visually hidden, still read: a caption with `captionVisible={false}`, and the table in chart view. */
  srOnly: "chart__sr",
  controls: "chart__controls",
  legend: "chart__legend",
  legendItem: "chart__legend-item",
  legendLabel: "chart__legend-label",
  viewToggle: "chart__view-toggle",
  plot: "chart__plot",
  status: "chart__status",
  tableWrap: "chart__table-wrap",
  table: "chart__table",
  sparkline: "sparkline",
  sparklinePlot: "sparkline__plot",
} as const;

export function chartRootClass(kind: ChartFrameKind): string {
  return `chart chart--${kind}`;
}

export function chartKeyClass(shape: ChartLegendShape): string {
  return `chart__key chart__key--${shape}`;
}

/** Default English text. Every adapter takes these as props, for translation. */
export const CHART_TEXT = {
  legendLabel: "Series",
  tableToggleLabel: "Table",
} as const;

/** The root's `data-view`, which the stylesheet reads to show the plot or the table. */
export type ChartFrameView = ChartView;
