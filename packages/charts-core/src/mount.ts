/**
 * `mountChart`, the entry point every adapter calls.
 *
 * Given a line, area, bar, donut or sparkline spec, it picks that kind's
 * renderer itself, as it always has. Any other kind passes its own renderer
 * (`mountChart(element, spec, renderer)`), so the code that draws it is
 * reached only from the component that uses it and a bundler can leave it out
 * everywhere else: see `renderer.ts`.
 *
 * Unovis is reached through deep entry points only. Its root barrel and its
 * framework wrappers pull in the map and graph components, and with them
 * `new URL("./maplibre-gl-worker.js", import.meta.url)`, which makes every
 * consumer's build emit a 485 KB worker nobody loads; the Angular wrapper's
 * single bundle drags in another ~1.16 MB gzip of lazy chunks (CHARTS.md, "Why
 * not the official wrappers"). The smoke gate fails if either comes back.
 */
import {
  mountRenderer,
  type ChartInstance,
  type ChartRenderer,
  type MountedChart as Mounted,
} from "./renderer.js";
import { donutRenderer, type DonutChartSpec } from "./renderers/donut.js";
import { sparklineRenderer, type SparklineSpec } from "./renderers/sparkline.js";
import { xyRenderer, type XYChartSpec } from "./renderers/xy.js";

export type { DonutChartSpec, SparklineSpec, XYChartSpec };

/** The kinds `mountChart` draws without being handed a renderer. */
export type ChartSpec = XYChartSpec | DonutChartSpec | SparklineSpec;

export type MountedChart<S = ChartSpec> = Mounted<S>;

/** The five original kinds, each sent to its own renderer. */
const builtIn: ChartRenderer<ChartSpec> = {
  structureOf(spec) {
    if (spec.kind === "donut") return donutRenderer.structureOf(spec);
    if (spec.kind === "sparkline") return sparklineRenderer.structureOf(spec);
    return xyRenderer.structureOf(spec);
  },
  // A spec only reaches an instance's `update` when its structure matches the
  // one it was built for, and every structure names its kind, so the instance
  // only ever sees specs of its own kind.
  create(element, spec) {
    if (spec.kind === "donut")
      return donutRenderer.create(element, spec) as ChartInstance<ChartSpec>;
    if (spec.kind === "sparkline")
      return sparklineRenderer.create(element, spec) as ChartInstance<ChartSpec>;
    return xyRenderer.create(element, spec) as ChartInstance<ChartSpec>;
  },
};

/**
 * Draw `spec` into `element`, which should be the frame's plot box.
 *
 * Call it in the browser only: once a component has mounted, never during a
 * server render. Unovis imports safely in Node, but it measures and draws
 * against a real document.
 */
export function mountChart(element: HTMLElement, spec: ChartSpec): MountedChart;
export function mountChart<S>(
  element: HTMLElement,
  spec: S,
  renderer: ChartRenderer<S>,
): MountedChart<S>;
export function mountChart(
  element: HTMLElement,
  spec: unknown,
  renderer?: ChartRenderer<unknown>,
): MountedChart<unknown> {
  return mountRenderer(element, spec, renderer ?? (builtIn as ChartRenderer<unknown>));
}
