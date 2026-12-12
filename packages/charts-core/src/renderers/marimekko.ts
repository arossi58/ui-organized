/**
 * Marimekko charts: a 100% stacked bar whose columns vary in width. Each row
 * is a column as wide as its share of the whole; each series is a cell in it,
 * as tall as its share of the column. A cell's area is its share of the
 * whole: revenue by channel, and by product line within each.
 *
 * The marks are our own XY component (`custom/marimekko.ts`) in one
 * XYContainer, 0 to 1 each way: column names under their columns' middles,
 * and the share of the column up the side.
 *
 * Every cell takes its series' colour, so a series reads across the columns.
 * The legend hides a series, and the columns are laid out again from what is
 * left. The pointer reads a cell; the keyboard steps through every cell in the
 * table's order, the rest stepping back.
 */
import { Axis } from "@unovis/ts/components/axis";
import { XYContainer } from "@unovis/ts/containers/xy-container";

import {
  MARIMEKKO_SELECTORS as S,
  MarimekkoSegments,
  type MarimekkoSegment,
  type MarimekkoSegmentsConfigInterface,
} from "../custom/marimekko.js";
import { formatIndex, formatValue, inferIndexType } from "../format.js";
import { readoutElement, readoutText, type ReadoutRow } from "../readout.js";
import type { ChartInstance, ChartInteraction, ChartRenderer } from "../renderer.js";
import { resolveSeries, toNumber, visibleSeries, type ResolvedSeries } from "../series.js";
import { marimekkoLayout, type MarimekkoCell, type MarimekkoLayout } from "../stats/marimekko.js";
import { shareText } from "../tables/hierarchy.js";
import { readChartTheme } from "../theme.js";
import type { ChartDatum, ChartIndexFormat, ChartSeries } from "../types.js";
import { HeldTooltip } from "./held-tooltip.js";
import { boundDatum, markActive, muteAllBut } from "./mark-state.js";
import { build_, duration, FIRST_FRAME, holder, part, type ChartSpecBase } from "./shared.js";

/** What a marimekko calls a cell's two shares, in the readout and the table. */
export interface MarimekkoShareLabels {
  column: string;
  total: string;
}

export const MARIMEKKO_SHARE_LABELS: MarimekkoShareLabels = {
  column: "Share of column",
  total: "Share of total",
};

export interface MarimekkoChartSpec extends ChartSpecBase {
  kind: "marimekko";
  /** The field naming each column. Columns sit left to right in the data's order. */
  index: string;
  /** The series cut into each column, bottom to top, in colour and legend order. */
  series: readonly ChartSeries[];
  /** Series not drawn, by key. */
  hidden?: readonly string[];
  indexFormat?: ChartIndexFormat;
  /** What the readout and the table call a cell's share of its column. Default "Share of column". */
  columnShareLabel?: string;
  /** What they call its share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each cell's share of its column inside it, where it fits whole. On by default. */
  labels?: boolean;
  /** Gridlines across the share axis. On by default. */
  grid?: boolean;
}

/** One cell as the table, the readout and the plot read it. */
export interface MarimekkoItem extends MarimekkoCell {
  /** `<column>:<series key>`: what the drawn cell carries. */
  key: string;
  /** Its column's name, as written. */
  name: string;
  seriesOf: ResolvedSeries;
  row: ChartDatum;
}

export interface MarimekkoView {
  resolved: ResolvedSeries[];
  shown: ResolvedSeries[];
  layout: MarimekkoLayout;
  /** Each column's name, as written, in the data's order. */
  names: string[];
  /** Every cell of every shown series, column by column, each bottom to top. */
  items: MarimekkoItem[];
  /** The cells drawn, which the keyboard steps through: those worth more than 0. */
  steps: MarimekkoItem[];
}

/** The columns and cells of what is shown: the model's table reads the same. */
export function marimekkoView(
  spec: Pick<MarimekkoChartSpec, "data" | "index" | "series" | "indexFormat" | "locale">,
  hidden: readonly string[],
): MarimekkoView {
  const resolved = resolveSeries(spec.series, hidden);
  const shown = visibleSeries(resolved);
  const data = spec.data;
  const layout = marimekkoLayout(data.map((row) => shown.map((s) => toNumber(row[s.key]))));
  const type = inferIndexType(data, spec.index);
  const names = data.map((row) =>
    formatIndex(row[spec.index], type, spec.indexFormat, spec.locale),
  );
  const items = layout.cells.map((cell): MarimekkoItem => {
    const s = shown[cell.series]!;
    return {
      ...cell,
      key: `${cell.column}:${s.key}`,
      name: names[cell.column]!,
      seriesOf: s,
      row: data[cell.column]!,
    };
  });
  return { resolved, shown, layout, names, items, steps: items.filter((item) => item.value > 0) };
}

/** A cell's readout: its series' value, then its shares of the column and of the whole. */
export function marimekkoReadout(
  item: MarimekkoItem,
  spec: Pick<MarimekkoChartSpec, "valueFormat" | "locale" | "columnShareLabel" | "totalShareLabel">,
): { title: string; rows: ReadoutRow[] } {
  const share = (label: string, value: number | null): ReadoutRow => ({
    label,
    value: shareText(value, spec.locale),
    colorVar: "transparent",
    shape: "rect",
  });
  return {
    title: item.name,
    rows: [
      {
        label: item.seriesOf.label,
        value: formatValue(item.value, spec.valueFormat, spec.locale),
        colorVar: item.seriesOf.colorVar,
        shape: "rect",
      },
      share(spec.columnShareLabel ?? MARIMEKKO_SHARE_LABELS.column, item.columnShare),
      share(spec.totalShareLabel ?? MARIMEKKO_SHARE_LABELS.total, item.totalShare),
    ],
  };
}

/** Draws `marimekko` specs. */
export const marimekkoRenderer: ChartRenderer<MarimekkoChartSpec> = {
  structureOf: () => "marimekko",
  create: createMarimekko,
};

/** The share axis' ticks: every quarter. */
const SHARE_TICKS = [0, 0.25, 0.5, 0.75, 1];

/** The cell a drawn element belongs to: the datum d3 bound to its group. */
function keyOf(el: Element | null): string | undefined {
  const group = el?.closest(`.${S.segment}`);
  return group ? (boundDatum(group) as MarimekkoSegment | undefined)?.key : undefined;
}

function buildMarimekko(element: HTMLElement, spec: MarimekkoChartSpec) {
  const doc = element.ownerDocument;
  const theme = readChartTheme(element);
  const view = marimekkoView(spec, spec.hidden ?? []);
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  const family = style?.fontFamily || "sans-serif";
  // Measured in the weight the stylesheet draws shares in, which a theme sets.
  const weight = style?.getPropertyValue("--type-weight-body-default").trim() || "500";
  const labels = spec.labels ?? true;

  const segments: MarimekkoSegment[] = view.steps.map((item) => ({
    key: item.key,
    series: item.seriesOf.key,
    colorVar: item.seriesOf.colorVar,
    x0: item.x0,
    x1: item.x1,
    y0: item.y0,
    y1: item.y1,
    label: labels ? shareText(item.columnShare, spec.locale) : undefined,
    row: item.row,
  }));
  const marks: MarimekkoSegmentsConfigInterface = {
    gap: 2,
    radius: theme.donutRadius,
    padding: theme.space1,
    labelFont: `${weight} ${theme.textSize}px ${family}`,
    labelSize: theme.textSize,
  };

  // Each drawn column's name under its middle. A column too narrow for its
  // name leaves it out where it would overlap the next.
  const columns = view.layout.columns.flatMap((c, i) =>
    c.x1 > c.x0 ? [{ at: (c.x0 + c.x1) / 2, name: view.names[i]! }] : [],
  );
  const nameAt = new Map(columns.map((c) => [c.at, c.name] as const));
  const xAxis = {
    tickValues: columns.map((c) => c.at),
    tickFormat: (v: number) => nameAt.get(v) ?? "",
    gridLine: false,
    tickLine: false,
    domainLine: true,
    tickTextHideOverlapping: true,
    // Every k-th label of an even set, not the greedy gaps hiding alone leaves.
    tickTextAdaptiveSets: true,
  };
  const yAxis = {
    tickValues: SHARE_TICKS,
    tickFormat: (v: number) =>
      formatValue(v, { style: "percent", maximumFractionDigits: 0 }, spec.locale),
    gridLine: spec.grid ?? true,
    tickLine: false,
    domainLine: false,
  };

  const byKey = new Map(view.steps.map((item, i) => [item.key, { item, step: i }] as const));
  const readout = (item: MarimekkoItem) => marimekkoReadout(item, spec);
  const content = (el: Element) => {
    const found = byKey.get(keyOf(el) ?? "");
    if (!found) return null;
    const { title, rows } = readout(found.item);
    return readoutElement(doc, title, rows);
  };
  const tooltip =
    (spec.tooltip ?? true)
      ? { triggers: { [S.cell]: (_: unknown, i: number, els: Element[]) => content(els[i]!) } }
      : undefined;

  return {
    view,
    segments,
    marks,
    xAxis,
    yAxis,
    container: {
      height: spec.height,
      duration: duration(),
      // The columns fill the plot from edge to edge, the first on the share
      // axis; above, room for the top share label, centred on its gridline.
      padding: { top: theme.space2, right: 0, bottom: 0, left: 0 },
      margin: { top: 0, right: 0, bottom: 0, left: theme.space1 },
      xDomain: [0, 1],
      yDomain: [0, 1],
    },
    tooltip,
    byKey,
    readout,
  };
}

function createMarimekko(
  element: HTMLElement,
  first: MarimekkoChartSpec,
): ChartInstance<MarimekkoChartSpec> {
  const doc = element.ownerDocument;
  let built = buildMarimekko(element, first);
  const marks = new MarimekkoSegments(build_(built.marks as Record<string, unknown>));
  const xAxis = part(new Axis(build_(built.xAxis)));
  const yAxis = part(new Axis(build_(built.yAxis)));
  const makeTooltip = () => (built.tooltip ? new HeldTooltip(built.tooltip as never) : undefined);
  let tooltip = makeTooltip();
  const containerConfig = () => ({
    ...built.container,
    components: [part(marks)],
    xAxis,
    yAxis,
    tooltip,
  });
  const container = holder(
    new XYContainer<MarimekkoSegment>(
      element,
      { ...containerConfig(), ...FIRST_FRAME } as never,
      built.segments,
    ),
  );

  const interaction: ChartInteraction = {
    get count() {
      return tooltip ? built.view.steps.length : 0;
    },
    show(i) {
      const item = built.view.steps[i]!;
      const { title, rows } = built.readout(item);
      const group = marks.segmentElement(item.key);
      const anchor = group?.querySelector(`.${S.cell}`) ?? group;
      if (anchor) tooltip?.hold(readoutElement(doc, title, rows), anchor);
      markActive(element, group ?? null);
      return readoutText(title, rows);
    },
    stepAt(target) {
      const key = keyOf(target instanceof Element ? target : null);
      return key === undefined ? undefined : built.byKey.get(key)?.step;
    },
    clear() {
      tooltip?.release();
      markActive(element, null);
    },
  };

  return {
    structure: "marimekko",
    interaction,
    highlight(key) {
      const shown = key !== null && built.view.shown.some((s) => s.key === key);
      muteAllBut(element, shown ? key : null);
    },
    update(spec) {
      built = buildMarimekko(element, spec);
      marks.setConfig(build_(built.marks as Record<string, unknown>));
      xAxis.setConfig(build_(built.xAxis));
      yAxis.setConfig(build_(built.yAxis));
      tooltip?.destroy();
      tooltip = makeTooltip();
      container.updateContainer(containerConfig() as never, true);
      container.setData(built.segments as never);
    },
    destroy() {
      container.destroy();
    },
  };
}
