/**
 * Brush and zoom, the part every page carries: the props a zoomable chart's
 * spec takes, and how much room its brush strip needs.
 *
 * Everything that zooms (the range math, the brush strip, Ctrl/Cmd + wheel,
 * the announcements) is in `@ui-organized/charts-core/zoom`, which an adapter
 * loads with `import()` only when a chart turns `zoom` on (`loadZoom`). A page
 * whose charts never zoom never fetches it, and the bundle it does load
 * carries only this file and a few lines in `renderer.ts` and
 * `interaction/steps.ts`. See CHARTS.md, "Brush and zoom".
 */
import type { ChartRenderer } from "../renderer.js";
import type { ChartZoomRange } from "../types.js";

/** What `@ui-organized/charts-core/zoom` exports, as the mount calls it. */
export interface ChartZoomModule {
  /** `renderer`, drawing a range of the rows, with a brush strip under the plot. */
  zoomable<S>(renderer: ChartRenderer<S>, host: ChartZoomHost): ChartRenderer<S>;
}

/**
 * What the zoom module borrows from the bundle that loaded it. It is built as
 * an entry of its own, so it carries its own copy of any module it imports;
 * these hold state the renderers read, so they have to be the loader's.
 */
export interface ChartZoomHost {
  /** Run `draw` with every transition it starts taking no time. */
  withoutMotion(draw: () => void): void;
}

/** Loads `@ui-organized/charts-core/zoom`. Each adapter passes its own `() => import(…)`. */
export type ChartZoomLoader = () => Promise<ChartZoomModule>;

/** The spec fields a zoomable chart (line, area, bar, composed, candlestick) takes. */
export interface ChartZoomSpec {
  /**
   * Brush and zoom: a brush strip under the plot, Ctrl/Cmd + wheel over it,
   * and `+`, `-` and `0` on the focus surface. Off by default. Not on
   * horizontal bars.
   */
  zoom?: boolean;
  /** The range shown, or null (or absent) for every row; a windowed line chart's window. */
  zoomRange?: ChartZoomRange | null;
  /** Called with the range the brush, the wheel or the keys asked for. */
  onZoomRangeChange?: (range: ChartZoomRange | null) => void;
  /** How to load the zoom module. Without it, `zoom` draws as if off. */
  loadZoom?: ChartZoomLoader;
}

/** The brush strip's height, the gap above it included, in px. */
export const ZOOM_STRIP_HEIGHT = 48;

/** Whether a chart's props turn zoom on: `zoom`, and not a horizontal bar chart. */
export function zoomEnabled(props: { zoom?: boolean; orientation?: unknown }): boolean {
  return props.zoom === true && props.orientation !== "horizontal";
}

/** The room a chart's plot box needs below its plot, for the brush strip. */
export function zoomStripHeight(props: { zoom?: boolean; orientation?: unknown }): number {
  return zoomEnabled(props) ? ZOOM_STRIP_HEIGHT : 0;
}

/** The spec fields a model passes through from its input. */
export function zoomSpecOf(input: ChartZoomSpec): ChartZoomSpec {
  return {
    zoom: input.zoom,
    zoomRange: input.zoomRange,
    onZoomRangeChange: input.onZoomRangeChange,
    loadZoom: input.loadZoom,
  };
}
