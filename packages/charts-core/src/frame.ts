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
 *       <li><button class="chart__legend-item" aria-pressed="true" data-series="revenue">
 *         <span class="chart__key chart__key--line"></span>
 *         <span class="chart__legend-label">Revenue</span>
 *       </button></li>
 *     </ul>
 *     <button class="chart__view-toggle" aria-pressed="false">Table</button>
 *   </div>
 *   <div class="chart__stage">
 *     <div class="chart__plot" aria-hidden="true"></div>   ← mountChart draws here
 *     <div class="chart__focus" tabindex="0" role="application"
 *          aria-label="…" aria-describedby="…hint"></div>
 *     <span id="…hint" hidden>Use the arrow keys…</span>
 *     <div class="chart__live chart__sr" aria-live="polite" aria-atomic="true"></div>
 *   </div>
 *   <div class="chart__table-wrap">
 *     <table class="chart__table">
 *       <caption>…</caption><thead>…</thead><tbody>…</tbody>
 *       <tfoot><tr><th scope="row">Target</th><td colspan="…">150</td></tr></tfoot>
 *     </table>
 *   </div>
 * </figure>
 * ```
 *
 * The plot is `aria-hidden` and empty until mount. The caption names the
 * figure; the table, visually hidden until the toggle shows it, is what a
 * screen reader reads.
 *
 * The focus surface, its hint and the live region are there when the keyboard
 * can step through the plot: `keyboard` is on (the default) and the plot has
 * readouts to show. The surface lies over the plot without taking the pointer,
 * so hovering still reaches the marks. It is a sibling of the plot, never
 * inside it, because nothing focusable may sit in an `aria-hidden` subtree.
 * It is an `application` because it takes every key it handles itself: a
 * screen reader in browse mode would otherwise keep the arrow keys for reading
 * the page. The hint is `hidden` and read only as the surface's description,
 * so browse mode never reads it twice. mountChart finds all three from the
 * plot box (`interaction/steps.ts`), so no adapter wires a key.
 *
 * Each legend button carries its series' key in `data-series`: a legend entry
 * under the pointer or keyboard focus sets the other series back
 * (`interaction/legend.ts`). The table's `<tfoot>` lists the chart's
 * references, one row each, and is left out when there are none.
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
  /** Holds the plot and what lies over it: the focus surface and the live region. */
  stage: "chart__stage",
  plot: "chart__plot",
  /** Takes focus over the plot, so the keyboard can step through its readouts. */
  focus: "chart__focus",
  /** Says each step the keyboard takes, politely. Rendered empty. */
  live: "chart__live",
  /** On the bar group or slice a step picked out; set by charts-core. */
  activeMark: "chart__mark--active",
  /** On every series but the one whose legend entry the pointer or focus is on; set by charts-core. */
  mutedMark: "chart__mark--muted",
  /** On each reference line drawn in the plot; set by charts-core. */
  reference: "chart__reference",
  /** On a stacked, expanded or stream area chart's bands, which are solid, with a gap between; set by charts-core. */
  solidArea: "chart__solid-area",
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
  keyboardHint: "Use the arrow keys to step through the values. Enter pins one, Escape clears it.",
} as const;

/** The root's `data-view`, which the stylesheet reads to show the plot or the table. */
export type ChartFrameView = ChartView;
