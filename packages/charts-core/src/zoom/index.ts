/**
 * `@ui-organized/charts-core/zoom`: brush and zoom, loaded only by a chart
 * that turns `zoom` on. Each adapter loads it with `import()` and passes the
 * loader in the chart's spec (`loadZoom`), so a bundler splits it into a chunk
 * of its own and a page whose charts never zoom never fetches it. The mount
 * (`renderer.ts`) wraps the chart's renderer with `zoomable` once it is in.
 */
export { zoomable, plotArea } from "./zoomable.js";
export {
  ZOOM_MIN_ROWS,
  defaultSpan,
  fitSpan,
  isWholeSpan,
  panSpan,
  sameSpan,
  wholeSpan,
  zoomRangeOf,
  zoomSpan,
  zoomSpanBy,
  type ZoomSpan,
} from "./range.js";
