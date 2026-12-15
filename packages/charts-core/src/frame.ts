import type { ChartScaleKind } from "./scales.js";
import type {
  ChartFrameKind,
  ChartLegendShape,
  ChartPalette,
  ChartTextSize,
  ChartView,
} from "./types.js";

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
 *     <div class="chart__scale chart__scale--sequential">      ← a graded-colour chart's, instead
 *       <span class="chart__scale-label">Sessions</span>
 *       <span class="chart__scale-ramp" aria-hidden="true">
 *         <span class="chart__scale-step" style="--chart-key-color: …"></span>  ← one per step
 *       </span>
 *       <span class="chart__scale-low">0</span>
 *       <span class="chart__scale-middle">…</span>             ← diverging only
 *       <span class="chart__scale-high">1,200</span>
 *     </div>
 *     <button class="chart__zoom-reset" type="button">Reset zoom</button>  ← zoomed only
 *     <button class="chart__view-toggle" aria-pressed="false">Table</button>
 *     <div class="chart__export" role="group" aria-label="Download">  ← with `exportable`
 *       <button type="button" class="chart__export-button" data-format="svg">SVG</button>
 *       <button type="button" class="chart__export-button" data-format="png">PNG</button>
 *     </div>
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
 * With `exportable`, the controls end in a group of two plain buttons that
 * save the chart as a file (`interaction/download.ts`, which each adapter
 * loads with a dynamic `import()` on the first click). The group shows even
 * with the table toggle off, so the controls row is there whenever it is.
 *
 * Each legend button carries its series' key in `data-series`: a legend entry
 * under the pointer or keyboard focus sets the other series back
 * (`interaction/legend.ts`). The table's `<tfoot>` lists the chart's
 * references, one row each, and is left out when there are none.
 *
 * A chart whose colour is a value on a graded scale (a heatmap's cells) has a
 * scale legend where the series legend goes: its label and end values are
 * text, and the ramp of steps between them is only paint, so it is hidden from
 * assistive tech, which reads the values in the table. It takes no input. Its
 * parts are not in CHART_CLASS: each adapter writes them as literal classes, as
 * Angular writes every class, so a page whose charts have no scale pays for
 * none of it.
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
  /** The Download group (`exportable`): an SVG and a PNG button. */
  export: "chart__export",
  exportButton: "chart__export-button",
  /** Shown in the controls while a zoomable chart is zoomed; sets the range back to everything. */
  zoomReset: "chart__zoom-reset",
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
  /** A zoomable chart's plot, inside the plot box above the brush; set by charts-core. */
  zoomView: "chart__zoom-view",
  /** A zoomable chart's brush strip, under the plot, inside the plot box; set by charts-core. */
  brush: "chart__brush",
  sparkline: "sparkline",
  sparklinePlot: "sparkline__plot",
} as const;

/**
 * The figure's classes. A text size other than the default `"md"` adds its own
 * modifier, which re-points the chart's text variables, and the brand palette
 * adds one that re-points its colours (see `styles/chart.css`). An unknown size
 * or palette is the default.
 */
export function chartRootClass(
  kind: ChartFrameKind,
  textSize?: ChartTextSize,
  palette?: ChartPalette,
): string {
  let name = `chart chart--${kind}`;
  if (textSize === "sm" || textSize === "lg") name += ` chart--text-${textSize}`;
  if (palette === "brand") name += ` ${CHART_BRAND_PALETTE_CLASS}`;
  return name;
}

/** The root class that recolours a chart in the brand palette (`styles/chart.css`). */
export const CHART_BRAND_PALETTE_CLASS = "chart--palette-brand";

export function chartKeyClass(shape: ChartLegendShape): string {
  return `chart__key chart__key--${shape}`;
}

export function chartScaleClass(kind: ChartScaleKind): string {
  return `chart__scale chart__scale--${kind}`;
}

/** Default English text. Every adapter takes these as props, for translation. */
export const CHART_TEXT = {
  legendLabel: "Series",
  tableToggleLabel: "Table",
  keyboardHint: "Use the arrow keys to step through the values. Enter pins one, Escape clears it.",
  /** The Download group's accessible name (`exportable`). */
  exportLabel: "Download",
  exportSvgLabel: "SVG",
  exportPngLabel: "PNG",
  /** The hint on a chart with `zoom` on, unless `keyboardHint` is given. */
  zoomKeyboardHint:
    "Use the arrow keys to step through the values. Enter pins one, Escape clears it. Plus and minus zoom in and out, 0 shows everything.",
  zoomResetLabel: "Reset zoom",
} as const;

/**
 * The focus surface's hint: the one given, or on a zoomable chart, the
 * default that also names the zoom keys.
 */
export function chartKeyboardHint(hint: string | undefined, zoom: boolean): string {
  if (hint !== undefined && hint !== CHART_TEXT.keyboardHint) return hint;
  return zoom ? CHART_TEXT.zoomKeyboardHint : CHART_TEXT.keyboardHint;
}

/**
 * Move focus from a control about to leave the controls (Reset zoom, once the
 * chart is no longer zoomed) to the chart's focus surface, so it is not lost
 * to the page. Nothing happens on a chart without one.
 */
export function focusChartSurface(from: Element): void {
  from
    .closest(".chart")
    ?.querySelector<HTMLElement>(`.${CHART_CLASS.focus}`)
    ?.focus({ preventScroll: true });
}

/** The root's `data-view`, which the stylesheet reads to show the plot or the table. */
export type ChartFrameView = ChartView;
