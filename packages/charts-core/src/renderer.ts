/**
 * The mount every chart shares, whatever draws it.
 *
 * React, Svelte, Vue and Angular each render the chart's frame (caption,
 * legend, table view) as their own markup, then hand the empty plot box to a
 * mount once they are in the browser. From there charts-core owns everything
 * drawn in it, so the plot is the same DOM in every library by construction,
 * not by four mappings kept in step.
 *
 * What draws a kind is its renderer, one module per kind under `renderers/`.
 * Nothing here names one: a page pays only for the renderers its charts pass
 * in, so a page with one line chart never ships a Sankey. The smoke gate's
 * core budgets hold that line.
 */
import { clearTextMeasurementCache } from "@unovis/ts/utils/text-measure";

import { bindLegend } from "./interaction/legend.js";
import { bindSteps } from "./interaction/steps.js";
import { bindSync } from "./interaction/sync.js";
import { warnIfNoChartColours, watchChartTheme } from "./theme.js";
import { withoutMotion } from "./renderers/shared.js";
import { zoomEnabled, type ChartZoomModule, type ChartZoomSpec } from "./zoom/spec.js";

/** A point on the page, as a pointer event gives it. */
export interface ChartPoint {
  clientX: number;
  clientY: number;
}

/**
 * What the keyboard and a click can do with a drawn chart: show the readout a
 * pointer would, one step at a time, and hold it there.
 *
 * A step is a row of the chart's table that the plot draws, in the table's
 * order: a month on a line chart, a slice on a donut. The driver in
 * `interaction/steps.ts` decides which step is shown and whether it is pinned;
 * a renderer only draws it.
 */
export interface ChartInteraction {
  /** How many steps there are. */
  readonly count: number;
  /**
   * Show step `i`'s readout, and mark it, as if the pointer were on it. It
   * stays, whatever the pointer does, until `clear`. Returns the readout as a
   * line of text, for the live region.
   */
  show(i: number): string;
  /**
   * The index value step `i` reads out: its month, its category. Present on
   * charts with an index axis, which can follow a linked cursor (`syncId`).
   */
  valueAt?(i: number): unknown;
  /**
   * The step a click on `target` picked, or undefined when it picked none.
   * `point` is where on the page, for a renderer that reads the row nearest
   * the pointer: read from the point, the step never lags the pointer, as one
   * read from the last hover can (a tap clicks before Unovis has taken in the
   * move that came with it).
   */
  stepAt(target: EventTarget | null, point?: ChartPoint): number | undefined;
  /** Hide what `show` drew, and give the plot back to the pointer. */
  clear(): void;
  /**
   * On a zoomed chart, which of all the rows step 0 is: the steps are the
   * range's rows. Absent, or 0, when every row is a step.
   */
  readonly offset?: number;
  /**
   * Zoom a zoomable chart: `in` or `out` around step `at` (the middle when
   * absent), `reset` to every row, or `pan` by `at` rows. Returns whether it
   * asked for a new range; the plot draws it when the range comes back in the
   * next spec, and `offset` says where the steps went.
   */
  zoom?(action: "in" | "out" | "reset" | "pan", at?: number): boolean;
}

/** One drawn chart, as a renderer made it. */
export interface ChartInstance<S> {
  /** The structure it was built for: see `ChartRenderer.structureOf`. */
  readonly structure: string;
  /** Redraw in place with a spec of the same structure. */
  update(spec: S): void;
  destroy(): void;
  /** Present when the plot has readouts the keyboard can step through. */
  readonly interaction?: ChartInteraction;
  /**
   * Set back every series but `key`'s, or none for null: the legend entry the
   * pointer or focus is on (`interaction/legend.ts`). A key not drawn, a
   * hidden series, sets none back.
   */
  highlight?(key: string | null): void;
}

/** How one kind of chart is drawn. */
export interface ChartRenderer<S> {
  /**
   * The parts of a spec that decide which drawn components exist. A spec with
   * the same structure updates in place, so data and colour changes animate; a
   * new structure is drawn from scratch.
   */
  structureOf(spec: S): string;
  create(element: HTMLElement, spec: S): ChartInstance<S>;
}

export interface MountedChart<S> {
  /** Redraw with new props. Animates unless motion is reduced. */
  update(spec: S): void;
  destroy(): void;
}

/**
 * Draw `spec` into `element`, which should be the frame's plot box, with
 * `renderer`.
 *
 * Call it in the browser only: once a component has mounted, never during a
 * server render. Unovis imports safely in Node, but it measures and draws
 * against a real document.
 */
export function mountRenderer<S>(
  element: HTMLElement,
  spec: S,
  renderer: ChartRenderer<S>,
): MountedChart<S> {
  let current: ChartInstance<S> | null = null;
  let latest = spec;
  let destroyed = false;
  // A chart with `zoom` on draws with its renderer wrapped by the zoom module,
  // which loads on first use; until then, and for every other chart, with the
  // renderer as given.
  let zoomable: ChartRenderer<S> | undefined;
  let zoomLoad: Promise<void> | undefined;
  const drawer = (next: S) => (zoomable && wantsZoom(next) ? zoomable : renderer);
  const loadZoom = (next: S): Promise<void> | null => {
    if (zoomable || !wantsZoom(next)) return null;
    zoomLoad ??= (next as ChartZoomSpec).loadZoom!().then(
      (module: ChartZoomModule) => {
        zoomable = module.zoomable(renderer, ZOOM_HOST);
      },
      // Unloadable, the chart still draws every row.
      () => undefined,
    );
    return zoomLoad;
  };
  // Each reads the instance each time: a new structure or theme replaces it.
  const sync = bindSync(element, () => current?.interaction, syncIdOf(spec));
  const steps = bindSteps(element, () => sync.wrap(current?.interaction));
  const legend = bindLegend(element, (key) => current?.highlight?.(key));
  const refresh = () => {
    steps.refresh();
    legend.refresh();
    sync.refresh();
  };
  const start = () => {
    if (!destroyed && !current) current = drawer(latest).create(element, latest);
  };
  warnIfNoChartColours(element);
  const waits = [fontsToLoad(element), loadZoom(latest)].filter(Boolean);
  if (waits.length) void Promise.all(waits).then(start);
  else start();
  // A theme that changes spacing, radius or type redraws the plot from scratch:
  // its radii and paddings are numbers in Unovis' config, and its label widths
  // were measured in the old type. Unovis' measurement cache is keyed by the
  // classes inside the plot, not by the theme around it, so it is cleared
  // first. A new font family is loaded before the redraw, as at mount.
  const stopWatching = watchChartTheme(element, () => {
    const redraw = () => {
      if (destroyed || !current) return;
      clearTextMeasurementCache();
      current.destroy();
      current = drawer(latest).create(element, latest);
      refresh();
    };
    const pending = fontsToLoad(element);
    if (pending) void pending.then(redraw);
    else redraw();
  });
  const draw = () => {
    if (destroyed || !current) return;
    const next = latest;
    const using = drawer(next);
    if (using.structureOf(next) !== current.structure) {
      current.destroy();
      current = using.create(element, next);
    } else {
      current.update(next);
    }
    refresh();
  };
  return {
    update(next) {
      // A model is rebuilt when any prop it reads changes, including the ones
      // only the table or legend use, so an equal spec is common and redrawing
      // it would only replay the transition to where the marks already are.
      if (sameSpec(next, latest)) return;
      latest = next;
      sync.setId(syncIdOf(next));
      // `zoom` turned on after mount: drawn as before until the module is in.
      void loadZoom(next)?.then(draw);
      draw();
    },
    destroy() {
      destroyed = true;
      steps.destroy();
      legend.destroy();
      sync.destroy();
      stopWatching();
      current?.destroy();
      current = null;
    },
  };
}

/** The linked-cursor group a spec joins, if its kind has one (`interaction/sync.ts`). */
const syncIdOf = (spec: unknown) => (spec as { syncId?: string } | null)?.syncId || undefined;

const ZOOM_HOST = { withoutMotion };

function wantsZoom(spec: unknown): boolean {
  const props = spec as ChartZoomSpec & { orientation?: unknown };
  return zoomEnabled(props) && typeof props.loadZoom === "function";
}

/** The same keys holding the same values: nothing the plot reads has changed. */
function sameSpec<S>(a: S, b: S): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) =>
    Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  );
}

/**
 * The webfont faces a chart's text is drawn in, loaded before the first draw.
 *
 * Unovis sizes the axes' margins from label widths it measures, and caches the
 * measurements. A webfont loads lazily, when text first asks for it, so at mount
 * `document.fonts` can report everything loaded while the chart's own face has
 * never been requested: the labels are measured in the fallback face, the real
 * one arrives a moment later and draws wider, and the margin stays as measured.
 * That shifted a stacked bar chart's plot by 6px from one run to the next.
 * Asking for the faces first makes the measurement the real face's every time.
 *
 * Returns null when there is nothing to wait for: no font API (jsdom, old
 * browsers) or every face already loaded, so a chart on a warm page draws in
 * the same tick it mounts.
 */
function fontsToLoad(element: HTMLElement): Promise<unknown> | null {
  const fonts = element.ownerDocument.fonts as FontFaceSet | undefined;
  const view = element.ownerDocument.defaultView;
  if (!fonts?.load || !view) return null;
  const family = view.getComputedStyle(element).fontFamily;
  if (!family) return null;
  // The weights chart text uses: tick and legend labels, the readout's values,
  // the donut's centre figure. The size only selects the face; any will do.
  const wanted = ["400", "500", "600"].map((weight) => `${weight} 12px ${family}`);
  if (fonts.status !== "loading" && wanted.every((font) => fonts.check(font))) return null;
  return Promise.all(wanted.map((font) => fonts.load(font).catch(() => []))).then(
    () => fonts.ready,
  );
}
