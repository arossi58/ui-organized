/**
 * A zoomable chart: any XY renderer (line, area, bar, composed, candlestick)
 * drawing a range of its rows, with the brush strip under it.
 *
 * The renderer is handed the range's rows as `data` and draws them as it
 * draws any data, so its axes, crosshair, keyboard steps and readouts all work
 * within the range with nothing zoom-specific in them. Around it, this adds:
 *
 * - the plot box's layout: the renderer draws into `.chart__zoom-view` at the
 *   plot's height, the strip (`.chart__brush`) sits under it;
 * - the strip, whose brush asks for a range (`strip.ts`);
 * - Ctrl/Cmd + wheel over the plot box, zooming around the pointer. A plain
 *   wheel is left to the page, so a chart never traps scrolling;
 * - the focus surface's zoom keys, through `interaction.zoom` and `offset`
 *   (`interaction/steps.ts` owns the keys);
 * - a polite announcement of each new range, and `data-zoomed` and
 *   `data-zoom-span` on the plot box.
 *
 * It never holds the range itself. Every interaction asks for one through
 * `onZoomRangeChange`, and draws it when the adapter passes it back as
 * `zoomRange`, so a controlled range works as any controlled prop does.
 */
import { formatIndex, inferIndexType } from "../format.js";
import { CHART_CLASS } from "../frame.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import type { ChartDatum, ChartSeries, ChartZoomRange } from "../types.js";
import type { ChartZoomHost, ChartZoomSpec } from "./spec.js";
import {
  defaultSpan,
  isWholeSpan,
  panSpan,
  sameSpan,
  zoomRangeOf,
  zoomSpan,
  zoomSpanBy,
  type ZoomSpan,
} from "./range.js";
import { createZoomStrip, type ZoomStrip, type ZoomStripConfig } from "./strip.js";

/** What the wrapper reads from any XY spec. */
interface ZoomableSpec extends ChartZoomSpec {
  kind: string;
  data: readonly ChartDatum[];
  index: string;
  height: number;
  indexFormat?: Parameters<typeof formatIndex>[2];
  locale?: string;
  /** A line chart's last-rows window: where an unzoomed live chart starts. */
  window?: number;
  series?: readonly ChartSeries[];
  hidden?: readonly string[];
  /** A candlestick's closing-price field, which its overview draws. */
  close?: string;
}

/** How far a wheel turns before the range moves a step, in px of `deltaY`. */
const WHEEL_STEP = 50;
/** A wheel step's zoom, in and out; the keys halve and double. */
const WHEEL_IN = 0.8;
const KEY_IN = 0.5;

/** `renderer`, drawing a range of the rows, with a brush strip under the plot. */
export function zoomable<S>(renderer: ChartRenderer<S>, host: ChartZoomHost): ChartRenderer<S> {
  return {
    structureOf: (spec) => `${renderer.structureOf(spec)}:zoom`,
    create: (element, spec) =>
      createZoomable(
        element,
        spec as unknown as ZoomableSpec,
        renderer as unknown as ChartRenderer<ZoomableSpec>,
        host,
      ) as unknown as ChartInstance<S>,
  };
}

/**
 * Where the plot sits in its view: the left margin Unovis gave it, and its
 * width, read off the container's own SVG (every part of an XYContainer is
 * translated by the left margin; its clip path is the plot, widened by
 * `clipPathExtend` each side). Null before it has drawn.
 */
export function plotArea(view: Element): { left: number; width: number } | null {
  const svg = view.querySelector("svg");
  const clip = svg?.querySelector(":scope > clipPath > rect");
  const moved = svg
    ? [...svg.children].find((c) => /translate\(/.test(c.getAttribute("transform") ?? ""))
    : undefined;
  if (!clip || !moved) return null;
  const left = Number(/translate\(\s*(-?[\d.e+-]+)/.exec(moved.getAttribute("transform")!)?.[1]);
  const width = Number(clip.getAttribute("width")) + 2 * Number(clip.getAttribute("x") ?? 0);
  return Number.isFinite(left) && Number.isFinite(width) && width > 0 ? { left, width } : null;
}

/** The overview the strip draws: the first series shown, or a candlestick's closes. */
function overviewOf(spec: ZoomableSpec): Pick<ZoomStripConfig, "value" | "colorVar"> {
  const number = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  if (spec.kind === "candlestick") {
    const field = spec.close ?? "close";
    return { value: (row) => number(row[field]), colorVar: "var(--color-chart-1)" };
  }
  const series = spec.series ?? [];
  const at = series.findIndex((s) => !spec.hidden?.includes(s.key));
  const shown = series[at];
  if (!shown) return { colorVar: "var(--color-chart-other)" };
  const slot = shown.color ?? (at < 14 ? at + 1 : "other");
  return { value: (row) => number(row[shown.key]), colorVar: `var(--color-chart-${slot})` };
}

const sameRange = (a: ChartZoomRange | null | undefined, b: ChartZoomRange | null | undefined) =>
  (a ?? null) === (b ?? null) || (!!a && !!b && sameIndex(a.from, b.from) && sameIndex(a.to, b.to));
const sameIndex = (a: unknown, b: unknown) =>
  a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;

function createZoomable(
  element: HTMLElement,
  first: ZoomableSpec,
  renderer: ChartRenderer<ZoomableSpec>,
  host: ChartZoomHost,
): ChartInstance<ZoomableSpec> {
  const doc = element.ownerDocument;
  const view = doc.createElement("div");
  view.className = CHART_CLASS.zoomView;
  const stripBox = doc.createElement("div");
  stripBox.className = CHART_CLASS.brush;
  element.append(view, stripBox);

  let latest = first;
  let span = spanOf(first);
  /** A span asked for and not yet back in a spec: the next zoom starts from it. */
  let asked: ZoomSpan | undefined;
  let rows = slice(first, span);
  let drawn = renderer.create(view, inner(first));
  let margin = { left: 0, right: 0 };

  function spanOf(spec: ZoomableSpec): ZoomSpan {
    return spec.zoomRange
      ? zoomSpan(spec.data, spec.index, spec.zoomRange)
      : defaultSpan(spec.data.length, spec.window);
  }
  function slice(spec: ZoomableSpec, s: ZoomSpan): readonly ChartDatum[] {
    return isWholeSpan(s, spec.data.length) ? spec.data : spec.data.slice(s[0], s[1] + 1);
  }
  /** The spec the renderer draws: the range's rows, the window already applied. */
  function inner(spec: ZoomableSpec): ZoomableSpec {
    return { ...spec, data: rows, window: undefined };
  }

  const reflect = () => {
    view.style.height = `${latest.height}px`;
    element.toggleAttribute("data-zoomed", latest.zoomRange != null);
    element.setAttribute("data-zoom-span", `${span[0]}-${span[1]}`);
  };

  /** The range asked for with `asked`. */
  let askedRange: ChartZoomRange | null = null;
  /**
   * Ask for a span, or with null for no range: every row, or a windowed
   * chart's window. Returns whether that is a change.
   */
  const ask = (next: ZoomSpan | null): boolean => {
    const { data, index, window } = latest;
    const target = next ?? defaultSpan(data.length, window);
    // Every row of an unwindowed chart is no range at all.
    const range =
      next === null || (window === undefined && isWholeSpan(next, data.length))
        ? null
        : zoomRangeOf(data, index, next);
    const now = asked ? askedRange : (latest.zoomRange ?? null);
    if (sameSpan(target, asked ?? span) && sameRange(range, now)) return false;
    asked = target;
    askedRange = range;
    latest.onZoomRangeChange?.(range);
    return true;
  };

  const stripConfig = (): ZoomStripConfig => ({
    rows: latest.data,
    ...overviewOf(latest),
    span,
    margin,
    onSpan: (next) => void ask(next),
  });
  const strip: ZoomStrip = createZoomStrip(stripBox, stripConfig());

  // The strip's ends follow the plot's, which Unovis lays out after it
  // measures its axes, on every draw and resize: the clip path's rect is
  // re-sized each time, so watching it is enough.
  const align = () => {
    const area = plotArea(view);
    if (!area) return;
    const next = {
      left: Math.round(area.left),
      right: Math.max(0, Math.round(view.clientWidth - area.left - area.width)),
    };
    if (next.left === margin.left && next.right === margin.right) return;
    margin = next;
    strip.update(stripConfig());
  };
  const View = doc.defaultView;
  const observer = View?.MutationObserver ? new View.MutationObserver(align) : undefined;
  let watched: Element | null = null;
  const watch = () => {
    const rect = view.querySelector("svg > clipPath > rect");
    if (rect && rect !== watched && observer) {
      observer.disconnect();
      observer.observe(rect, { attributes: true });
      watched = rect;
    }
    align();
  };
  watch();
  reflect();

  // Ctrl/Cmd + wheel zooms around the pointer; a plain wheel scrolls the page.
  let wheel = 0;
  const onWheel = (event: WheelEvent) => {
    if (!(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    wheel += event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    if (Math.abs(wheel) < WHEEL_STEP) return;
    const factor = wheel < 0 ? WHEEL_IN : 1 / WHEEL_IN;
    wheel = 0;
    const now = asked ?? span;
    const area = plotArea(view);
    const box = view.getBoundingClientRect();
    const share = area
      ? Math.max(0, Math.min(1, (event.clientX - box.left - area.left) / area.width))
      : 0.5;
    ask(zoomSpanBy(now, latest.data.length, factor, now[0] + share * (now[1] - now[0])));
  };
  element.addEventListener("wheel", onWheel, { passive: false });

  const zoom = (action: "in" | "out" | "reset" | "pan", at?: number): boolean => {
    const count = latest.data.length;
    const now = asked ?? span;
    if (action === "reset") return ask(null);
    if (action === "pan") return ask(panSpan(now, count, at ?? 0));
    const factor = action === "in" ? KEY_IN : 1 / KEY_IN;
    return ask(zoomSpanBy(now, count, factor, at === undefined ? undefined : span[0] + at));
  };

  const interaction: ChartInteraction = {
    get count() {
      return drawn.interaction?.count ?? 0;
    },
    get offset() {
      return span[0];
    },
    show: (i) => drawn.interaction?.show(i) ?? "",
    // Linked cursors match by value (`interaction/sync.ts`), over the rows in view.
    valueAt: (i) => drawn.interaction?.valueAt?.(i),
    // A press on the strip is the brush's, never a step.
    stepAt: (target, point) =>
      target instanceof Node && stripBox.contains(target)
        ? undefined
        : drawn.interaction?.stepAt(target, point),
    clear: () => drawn.interaction?.clear(),
    zoom,
  };

  const announce = () => {
    const live = element.closest(`.${CHART_CLASS.stage}`)?.querySelector(`.${CHART_CLASS.live}`);
    if (!live) return;
    const type = inferIndexType(latest.data, latest.index);
    const text = (row: ChartDatum | undefined) =>
      formatIndex(row?.[latest.index], type, latest.indexFormat, latest.locale);
    live.textContent = `${text(latest.data[span[0]])}–${text(latest.data[span[1]])}`;
  };

  return {
    get structure() {
      return `${renderer.structureOf(latest)}:zoom`;
    },
    get interaction() {
      return drawn.interaction ? interaction : undefined;
    },
    highlight: (key) => drawn.highlight?.(key),
    update(spec) {
      const before = latest;
      latest = spec;
      asked = undefined;
      const next = spanOf(spec);
      const rangeChanged = !sameRange(before.zoomRange, spec.zoomRange);
      const moved = !sameSpan(next, span) || spec.data !== before.data;
      span = next;
      if (moved) rows = slice(spec, span);
      const drawThis = inner(spec);
      if (renderer.structureOf(drawThis) !== drawn.structure) {
        drawn.destroy();
        drawn = renderer.create(view, drawThis);
      } else if (rangeChanged) {
        // A new range is drawn at once: marks sliding between two sets of
        // rows only smear.
        host.withoutMotion(() => drawn.update(drawThis));
      } else {
        drawn.update(drawThis);
      }
      reflect();
      strip.update(stripConfig());
      watch();
      if (rangeChanged) announce();
    },
    destroy() {
      element.removeEventListener("wheel", onWheel);
      observer?.disconnect();
      strip.destroy();
      drawn.destroy();
      view.remove();
      stripBox.remove();
      element.removeAttribute("data-zoomed");
      element.removeAttribute("data-zoom-span");
    },
  };
}
