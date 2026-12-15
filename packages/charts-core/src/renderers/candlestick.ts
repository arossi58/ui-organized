/**
 * Candlestick charts: how a price moved in each period. Each row is a candle:
 * a body from the period's open to its close, and a wick from its low to its
 * high.
 *
 * The marks are our own XY component (`custom/candles.ts`) in one XYContainer,
 * between a category axis and a value axis, with the references every XY chart
 * has. Candles sit evenly in the data's order, so a market's closed days leave
 * no gaps.
 *
 * A candle that closed at or above its open takes the first palette slot and a
 * hollow body; one that closed below takes the second and a filled body: a
 * polarity in the palette's first pair, never the status colours, with hollow
 * against filled saying the same without colour.
 *
 * The pointer reads a whole candle, wherever it is in the candle's column; the
 * keyboard steps through them in the table's order.
 */
import { XYContainer } from "@unovis/ts/containers/xy-container";
import { Axis } from "@unovis/ts/components/axis";

import { Candles, type Candle } from "../custom/candles.js";
import {
  axisValueFormatter,
  formatIndex,
  formatValue,
  inferIndexType,
  niceValueDomain,
  tickPrecision,
  VALUE_TICKS,
  valueTicks,
} from "../format.js";
import { CHART_MARKS } from "../marks.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import { placeReferences, referenceValues } from "../references.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { chartColorVar, toNumber } from "../series.js";
import { cached } from "../stats/memo.js";
import { readChartTheme } from "../theme.js";
import type {
  ChartCandlestickKind,
  ChartDatum,
  ChartIndexFormat,
  ChartLegendShape,
  ChartReference,
} from "../types.js";
import { PlacedTooltip } from "./held-tooltip.js";
import { markActive, muteAllBut } from "./mark-state.js";
import { referenceParts, zeroLinePart } from "./reference-parts.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";
import type { ChartZoomSpec } from "../zoom/spec.js";
import { signedFormat } from "./waterfall.js";

/** What a candlestick calls its kinds of candle and its four values, in the legend, the readout and the table. */
export interface CandlestickLabels {
  up: string;
  down: string;
  open: string;
  high: string;
  low: string;
  close: string;
}

export const CANDLESTICK_LABELS: CandlestickLabels = {
  up: "Up",
  down: "Down",
  open: "Open",
  high: "High",
  low: "Low",
  close: "Close",
};

/** The fields a row's four values are read from, unless the chart names others. */
export const CANDLESTICK_FIELDS = {
  open: "open",
  high: "high",
  low: "low",
  close: "close",
} as const;

export interface CandlestickChartSpec extends ChartSpecBase, ChartZoomSpec {
  kind: "candlestick";
  /** The field each candle is named by: its day, week or other period. */
  index: string;
  /** The field holding the period's first value. Default `"open"`. */
  open?: string;
  /** The field holding its highest. Default `"high"`. */
  high?: string;
  /** The field holding its lowest. Default `"low"`. */
  low?: string;
  /** The field holding its last. Default `"close"`. */
  close?: string;
  /** The kinds of candle the legend hides: `up`, `down`. */
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** Fix either end of the value axis; `undefined` leaves that end to the data, rounded out to a tick. */
  yDomain?: [number | undefined, number | undefined];
  /** Gridlines across the value axis. On by default. */
  grid?: boolean;
  /** Lines and bands to read the data against, each named on the plot and under the table. */
  references?: readonly ChartReference[];
  /** Names for the kinds of candle and the four values. */
  labels?: Partial<CandlestickLabels>;
}

/** Each kind's colour: the palette's first pair. */
export const CANDLESTICK_COLORS: Record<ChartCandlestickKind, string> = {
  up: chartColorVar(1),
  down: chartColorVar(2),
};

/** Each kind's key, as its body is drawn: an up candle hollow, a down one filled. */
export const CANDLESTICK_SHAPES: Record<ChartCandlestickKind, ChartLegendShape> = {
  up: "hollow",
  down: "rect",
};

/** A row's four values and its kind, or `null` for a row missing any of them. */
export interface OhlcRow {
  open: number;
  high: number;
  low: number;
  close: number;
  kind: ChartCandlestickKind;
}

type Fields = Pick<CandlestickChartSpec, "open" | "high" | "low" | "close">;

/** Each row's values, worked out once per data and fields: the model's table reads the same. */
export function candlestickLayout(
  data: readonly ChartDatum[],
  fields: Fields,
): { rows: (OhlcRow | null)[]; extent: [number, number] | null } {
  const f = { ...CANDLESTICK_FIELDS, ...definedOnly(fields) };
  return cached(data, `candlestick:${f.open}:${f.high}:${f.low}:${f.close}`, () => {
    let min = Infinity;
    let max = -Infinity;
    const rows = data.map((row): OhlcRow | null => {
      const open = toNumber(row[f.open]);
      const high = toNumber(row[f.high]);
      const low = toNumber(row[f.low]);
      const close = toNumber(row[f.close]);
      if (open === null || high === null || low === null || close === null) return null;
      // Whatever the data says, the wick reaches the body: a high below the
      // open or close is drawn to the body's top.
      min = Math.min(min, low, open, close);
      max = Math.max(max, high, open, close);
      return { open, high, low, close, kind: close >= open ? "up" : "down" };
    });
    return { rows, extent: min <= max ? [min, max] : null };
  });
}

function definedOnly(fields: Fields): Partial<Record<keyof Fields, string>> {
  const out: Partial<Record<keyof Fields, string>> = {};
  for (const key of ["open", "high", "low", "close"] as const) {
    if (fields[key]) out[key] = fields[key];
  }
  return out;
}

/** A candle's change from its open to its close, with its sign. */
export function candleChange(
  row: OhlcRow,
  format: CandlestickChartSpec["valueFormat"],
  locale: string | undefined,
): string {
  return formatValue(row.close - row.open, signedFormat(format), locale);
}

/**
 * Prices are written to the cent, but an axis whose every tick is whole reads
 * "$190", not "$190.00": a format that leaves its fraction digits to its style
 * (a currency's are 2) drops them on whole ticks. The readout and the table
 * keep the format as given.
 */
export function wholeTicks(
  ticks: readonly number[],
  format: CandlestickChartSpec["valueFormat"],
): CandlestickChartSpec["valueFormat"] {
  if (typeof format !== "object" || format.minimumFractionDigits !== undefined) return format;
  if (format.maximumFractionDigits !== undefined) return format;
  return ticks.every(Number.isInteger) ? { ...format, minimumFractionDigits: 0 } : format;
}

/** At most this many names along the index axis, at an even stride. */
const INDEX_TICKS = 8;

/** The index positions named on the axis: every one, or every 2nd, 5th, 10th… so at most `INDEX_TICKS` are. */
export function candleTicks(count: number): number[] {
  let stride = 1;
  for (let scale = 1; Math.ceil(count / stride) > INDEX_TICKS; scale *= 10) {
    stride =
      [1, 2, 5].map((s) => s * scale).find((s) => Math.ceil(count / s) <= INDEX_TICKS) ??
      scale * 10;
  }
  return Array.from({ length: Math.ceil(count / stride) }, (_, i) => i * stride);
}

function candlestickStructure(spec: CandlestickChartSpec): string {
  // Each reference is a component of its own; moving one is an update, adding
  // one a new structure.
  const refs = spec.references?.length
    ? `:refs${spec.references.map((r) => ("from" in r ? "b" : "l")).join("")}`
    : "";
  return `candlestick${refs}`;
}

/** Draws `candlestick` specs. */
export const candlestickRenderer: ChartRenderer<CandlestickChartSpec> = {
  structureOf: candlestickStructure,
  create: createCandlestick,
};

interface CandlestickBuild {
  /** The candles drawn: every complete row but those of a hidden kind. */
  candles: Candle[];
  marks: Record<string, unknown>;
  parts: ReturnType<typeof referenceParts>["bands"];
  xAxis: Record<string, unknown>;
  yAxis: Record<string, unknown>;
  container: Record<string, unknown>;
  tooltip: boolean;
  /** The kinds drawn. */
  shown: ReadonlySet<string>;
  title(row: ChartDatum): string;
  readout(position: number): ReadoutRow[];
}

function buildCandlestick(element: HTMLElement, spec: CandlestickChartSpec): CandlestickBuild {
  const theme = readChartTheme(element);
  const data = [...spec.data];
  const labels = { ...CANDLESTICK_LABELS, ...spec.labels };
  const hidden = new Set(spec.hidden ?? []);
  const type = inferIndexType(data, spec.index);
  const indexText = (value: unknown) => formatIndex(value, type, spec.indexFormat, spec.locale);
  const family =
    element.ownerDocument.defaultView?.getComputedStyle(element).fontFamily || "sans-serif";

  const { rows, extent } = candlestickLayout(spec.data, spec);
  // Candles are categories in the data's order, whatever the index holds.
  const placed = placeReferences(spec.references, data, spec.index, "category");
  // The domain is every candle's, shown or not, so hiding a kind moves nothing.
  // Prices are read against each other, not against 0, so 0 joins only when
  // the data reaches it.
  const valueDomain = extent
    ? niceValueDomain(
        [{ v: extent[0] }, { v: extent[1] }],
        ["v"],
        { include: referenceValues(placed) },
        spec.yDomain,
      )
    : null;
  const ticks = valueDomain ? valueTicks(valueDomain) : undefined;
  const valueTick = axisValueFormatter(
    extent ? Math.max(Math.abs(extent[0]), Math.abs(extent[1])) : 0,
    ticks ? tickPrecision(ticks, wholeTicks(ticks, spec.valueFormat)) : spec.valueFormat,
    spec.locale,
  );

  const candles: Candle[] = rows.flatMap((row, i) =>
    row && !hidden.has(row.kind)
      ? [
          {
            key: `${i}`,
            position: i,
            ...row,
            colorVar: CANDLESTICK_COLORS[row.kind],
            row: data[i]!,
          },
        ]
      : [],
  );
  const position = (d: Candle) => d.position;

  const { bands, lines, gutter, labelRow } = referenceParts(placed, {
    x: position as never,
    horizontal: false,
    theme,
    family,
    // A band on candles covers them whole: half a step either side.
    widen: 0.5,
  });
  const zero = zeroLinePart(position as never, "y", valueDomain, false);

  const indexAxis = {
    tickFormat: (i: number) => indexText(data[Math.round(i)]?.[spec.index]),
    tickValues: candleTicks(data.length),
    gridLine: false,
    tickLine: false,
    tickTextHideOverlapping: true,
    // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
    tickTextAdaptiveSets: true,
  };
  const valueAxis = {
    tickFormat: valueTick,
    numTicks: VALUE_TICKS,
    ...(ticks ? { tickValues: ticks } : {}),
    gridLine: spec.grid ?? true,
    tickLine: false,
    domainLine: false,
  };

  const value = (v: number) => formatValue(v, spec.valueFormat, spec.locale);
  const readout = (i: number): ReadoutRow[] => {
    const row = rows[i]!;
    const plain = (label: string, v: number): ReadoutRow => ({
      label,
      value: value(v),
      colorVar: "transparent",
      shape: "rect",
    });
    // The kind in words, with the change that made it, keyed as its body is drawn.
    return [
      {
        label: labels[row.kind],
        value: candleChange(row, spec.valueFormat, spec.locale),
        colorVar: CANDLESTICK_COLORS[row.kind],
        shape: CANDLESTICK_SHAPES[row.kind],
      },
      plain(labels.open, row.open),
      plain(labels.high, row.high),
      plain(labels.low, row.low),
      plain(labels.close, row.close),
    ];
  };

  return {
    candles,
    marks: {
      bodyMaxWidth: Math.round(CHART_MARKS.barMaxWidth * (2 / 3)),
      bodyFraction: 0.6,
      strokeWidth: 1.5,
      radius: Math.min(theme.barRadius, 1),
    },
    parts: [...bands, zero, ...lines],
    xAxis: indexAxis,
    yAxis: valueAxis,
    container: {
      height: spec.height,
      duration: duration(),
      // Room inside the plot for a reference label's gutter and row.
      padding: {
        top: Math.max(theme.space2, labelRow),
        right: Math.max(theme.space4, gutter),
        bottom: 0,
        left: theme.space4,
      },
      margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      xDomain: [-0.5, Math.max(data.length, 1) - 0.5],
      ...(valueDomain ? { yDomain: valueDomain } : {}),
    },
    tooltip: spec.tooltip ?? true,
    shown: new Set((["up", "down"] as const).filter((k) => !hidden.has(k))),
    title: (row) => indexText(row[spec.index]),
    readout,
  };
}

function createCandlestick(
  element: HTMLElement,
  first: CandlestickChartSpec,
): ChartInstance<CandlestickChartSpec> {
  let index = first.index;
  const doc = element.ownerDocument;
  let build = buildCandlestick(element, first);
  const marks = new Candles(build_(build.marks));
  const parts = build.parts.map((p) => p.make(build_(p.config)));
  const xAxis = part(new Axis(build_(build.xAxis)));
  const yAxis = part(new Axis(build_(build.yAxis)));
  const makeTooltip = () => (build.tooltip ? new PlacedTooltip({} as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...build.container,
    components: [part(marks), ...parts],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<Candle>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      build.candles,
    ),
  );

  // The candle the keyboard or a pin is showing, which hover leaves alone, and
  // the candle the pointer is reading: places in `build.candles`.
  let shown: number | undefined;
  let hovered: number | undefined;
  const readout = (i: number) => {
    const candle = build.candles[i]!;
    return readoutElement(doc, build.title(candle.row), build.readout(candle.position));
  };
  const place = (i: number | undefined) =>
    i === undefined ? undefined : marks.candleElement(build.candles[i]!.position);

  const onPointerMove = (event: PointerEvent) => {
    if (!tooltip || shown !== undefined) return;
    const position = marks.candleAt(event.clientX, event.clientY);
    const i = position === undefined ? -1 : build.candles.findIndex((c) => c.position === position);
    const next = i < 0 ? undefined : i;
    if (next === hovered) return;
    hovered = next;
    const el = place(next);
    if (next !== undefined && el) {
      tooltip.render(readout(next));
      tooltip.placeByElement(el);
    } else {
      tooltip.hide();
    }
    markActive(element, el ?? null);
  };
  const onPointerLeave = () => {
    if (shown !== undefined) return;
    hovered = undefined;
    tooltip?.hide();
    markActive(element, null);
  };
  element.addEventListener("pointermove", onPointerMove);
  element.addEventListener("pointerleave", onPointerLeave);

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? build.candles.length : 0;
    },
    show(i) {
      shown = i;
      hovered = undefined;
      const el = place(i);
      if (el) tooltip?.hold(readout(i), el);
      markActive(element, el ?? null);
      const candle = build.candles[i]!;
      return readoutText(build.title(candle.row), build.readout(candle.position));
    },
    valueAt: (i) => build.candles[i]?.row[index],
    stepAt(_target, point) {
      // A click pins the candle in the pointer's column, wherever along it.
      // Read from the point: a tap moves no pointer first, and its touch
      // leaves the plot before the click.
      if (!point) return hovered;
      const position = marks.candleAt(point.clientX, point.clientY);
      const i = build.candles.findIndex((c) => c.position === position);
      return i < 0 ? hovered : i;
    },
    clear() {
      shown = undefined;
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: candlestickStructure(first),
    interaction,
    highlight(key) {
      muteAllBut(element, key !== null && build.shown.has(key) ? key : null);
    },
    update(spec) {
      build = buildCandlestick(element, spec);
      index = spec.index;
      marks.setConfig(build_(build.marks));
      build.parts.forEach((p, i) => parts[i]!.setConfig(build_(p.config)));
      xAxis.setConfig(build_(build.xAxis));
      yAxis.setConfig(build_(build.yAxis));
      // A candle shown before is shown again by the driver once this returns.
      shown = undefined;
      hovered = undefined;
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(build.candles as never);
    },
    destroy() {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      container.destroy();
    },
  };
}
