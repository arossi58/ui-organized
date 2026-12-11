/**
 * A dot chart's marks, drawn as a Unovis XY component of our own: per row, a
 * dot for each series' value, and what joins them to the axis or each other.
 *
 * - **Dot:** the dots alone, every series' on the row's line.
 * - **Lollipop:** each dot on a stem from the baseline, in its series' colour.
 *   Two or more series sit side by side in the row, as grouped bars do.
 * - **Dumbbell:** the dots, joined by a bar from the least value to the most.
 *
 * Each row is one group, which is what a step picks out and the readout is
 * placed by. Each dot and stem carries its series' key (`unovis-series-key`),
 * so the legend's highlight sets a series back across every row.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartDatum, ChartDotVariant } from "../types.js";

/** One series' value in a row. */
export interface DotValue {
  key: string;
  value: number;
  colorVar: string;
}

/** One row of the chart: where it sits along the index, and its values. */
export interface DotRow {
  /** Unovis' join key: the row's place in the data, so a row stays itself across updates. */
  key: string;
  /** Its place along the index axis: rows sit at 0, 1, 2… in the data's order. */
  position: number;
  /** Each shown series' value, in series order. A missing value, or one outside the value axis, is left out. */
  values: DotValue[];
  row: ChartDatum;
}

export interface DotRowsConfigInterface extends Partial<XYComponentConfigInterface<DotRow>> {
  variant?: ChartDotVariant;
  /** Values run across and rows down, as on a horizontal bar chart. */
  horizontal?: boolean;
  /** The shown series' keys, in order: a lollipop's place in its row. */
  slots?: readonly string[];
  /** Where a lollipop's stems start: 0, or the value axis' end nearest it. */
  baseline?: number;
  /** A dot's diameter, in px. */
  dotSize?: number;
  /** A lollipop's stem, in px. */
  stemWidth?: number;
  /** A dumbbell's bar, in px. */
  connectorWidth?: number;
}

export const DotRowsDefaultConfig: DotRowsConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.position,
  y: (d) => d.position,
  excludeFromDomainCalculation: true,
  variant: "dot",
  horizontal: false,
  slots: [],
  baseline: 0,
  dotSize: 10,
  stemWidth: 2,
  connectorWidth: 4,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  row: "chart__dot-row",
  dot: "chart__dot",
  stem: "chart__dot-stem",
  connector: "chart__dot-connector",
} as const;

/** A line in a row: a lollipop's stem, or a dumbbell's bar. */
interface Segment {
  key: string;
  /** Its row's place along the index. */
  position: number;
  from: number;
  to: number;
  /** Across the row from its line, in px: a lollipop's place among its series. */
  offset: number;
  /** A stem's series, which colours it; a dumbbell's bar has none. */
  series?: DotValue;
}

/** A dot, with its row's place and its own place across the row. */
interface Dot extends DotValue {
  position: number;
  offset: number;
}

type Point = readonly [number, number];

const round = (v: number) => Math.round(v * 100) / 100;

export class DotRows extends XYComponentCore<DotRow, DotRowsConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = DotRowsDefaultConfig as never;

  constructor(config?: DotRowsConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // Dots whose value sits on the value axis' end are drawn whole, not cut
    // in half at the plot's edge; the renderer leaves out values past it.
    this.clippable = false;
  }

  /** Where a value sits in row `position`, `offset` px across the row from its line. */
  private placer() {
    const { horizontal } = this.config;
    const valueScale = horizontal ? this.xScale : this.yScale;
    const indexScale = horizontal ? this.yScale : this.xScale;
    return (position: number, value: number, offset = 0): Point => {
      const along = indexScale(position) + offset;
      const at = valueScale(value);
      return horizontal ? [round(at), round(along)] : [round(along), round(at)];
    };
  }

  /** Each series' place across a row, in px from its line: all 0 but a lollipop's with two or more. */
  private offsets(): (key: string) => number {
    const { variant, slots = [], dotSize = 10, horizontal } = this.config;
    if (variant !== "lollipop" || slots.length < 2) return () => 0;
    const indexScale = horizontal ? this.yScale : this.xScale;
    const step = Math.abs(indexScale(1) - indexScale(0));
    // A dot's width and a little between, or less where the rows are close,
    // so a row's lollipops keep to four fifths of its step.
    const width = Math.min(dotSize + 4, (step * 0.8) / slots.length);
    return (key) => (slots.indexOf(key) - (slots.length - 1) / 2) * width;
  }

  private segmentsOf(row: DotRow, offsetOf: (key: string) => number): Segment[] {
    const { variant, baseline = 0 } = this.config;
    const { position } = row;
    if (variant === "lollipop")
      return row.values.map((v) => ({
        key: v.key,
        position,
        from: baseline,
        to: v.value,
        offset: offsetOf(v.key),
        series: v,
      }));
    if (variant === "dumbbell" && row.values.length >= 2) {
      const values = row.values.map((v) => v.value);
      return [
        { key: "span", position, from: Math.min(...values), to: Math.max(...values), offset: 0 },
      ];
    }
    return [];
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { baseline = 0, dotSize = 10, stemWidth = 2, connectorWidth = 4 } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const rows: DotRow[] = this.datamodel.data ?? [];
    const place = this.placer();
    const offsetOf = this.offsets();
    // A lollipop grows from its baseline; a dot or a dumbbell's bar fades in
    // where it stands, and its dots grow from nothing.
    const grows = this.config.variant === "lollipop";

    const groups = this.g
      .selectAll<SVGGElement, DotRow>(`.${S.row}`)
      .data(rows, (d) => d.key)
      .join(
        (enter) => enter.append("g").attr("class", S.row),
        (update) => update,
        (exit) => exit.remove(),
      )
      // Rows in the data's order, whatever order they joined in.
      .order();

    const start = (s: Segment) => place(s.position, s.from, s.offset);
    const end = (s: Segment) => place(s.position, s.to, s.offset);
    const lines = groups
      .selectAll<SVGLineElement, Segment>("line")
      .data((row) => this.segmentsOf(row, offsetOf), (s) => s.key)
      .join(
        (enter) =>
          enter
            .append("line")
            .attr("class", (s) => (s.series ? S.stem : S.connector))
            .attr(SERIES_KEY_ATTR, (s) => (s.series ? `key:${s.series.key}` : null))
            // A stem starts as a point on the baseline; a dumbbell's bar where it ends.
            .attr("x1", (s) => start(s)[0])
            .attr("y1", (s) => start(s)[1])
            .attr("x2", (s) => (grows ? start(s) : end(s))[0])
            .attr("y2", (s) => (grows ? start(s) : end(s))[1])
            .attr("opacity", grows ? 1 : 0),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr("stroke", (s) => s.series?.colorVar ?? null)
      .attr("stroke-width", (s) => (s.series ? stemWidth : connectorWidth));
    smartTransition(lines, duration)
      .attr("x1", (s) => start(s)[0])
      .attr("y1", (s) => start(s)[1])
      .attr("x2", (s) => end(s)[0])
      .attr("y2", (s) => end(s)[1])
      .attr("opacity", 1);

    const at = (d: Dot, value = d.value) => place(d.position, value, d.offset);
    const dots = groups
      .selectAll<SVGCircleElement, Dot>(`.${S.dot}`)
      .data(
        (row) => row.values.map((v) => ({ ...v, position: row.position, offset: offsetOf(v.key) })),
        (d) => d.key,
      )
      .join(
        (enter) =>
          enter
            .append("circle")
            .attr("class", S.dot)
            .attr(SERIES_KEY_ATTR, (d) => `key:${d.key}`)
            .attr("cx", (d) => at(d, grows ? baseline : d.value)[0])
            .attr("cy", (d) => at(d, grows ? baseline : d.value)[1])
            .attr("r", grows ? dotSize / 2 : 0),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr("fill", (d) => d.colorVar)
      // Over the row's lines, in series order.
      .raise();
    smartTransition(dots, duration)
      .attr("cx", (d) => at(d)[0])
      .attr("cy", (d) => at(d)[1])
      .attr("r", dotSize / 2);
  }

  /** The row whose line is nearest a point on screen, along the index axis. */
  rowAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const rows = this.datamodel.data ?? [];
    if (!ctm || !rows.length) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const { horizontal } = this.config;
    const indexScale = horizontal ? this.yScale : this.xScale;
    // Rows sit at whole positions, so the nearest is the rounded one; past
    // half a step beyond the first or last, there is none.
    const nearest = Math.round(Number(indexScale.invert(horizontal ? at.y : at.x)));
    return rows.find((r) => r.position === nearest)?.position;
  }

  /** A row's drawn group, by its place along the index. */
  rowElement(position: number): SVGGElement | undefined {
    return this.g
      .selectAll<SVGGElement, DotRow>(`.${S.row}`)
      .filter((d) => d.position === position)
      .node() ?? undefined;
  }
}
