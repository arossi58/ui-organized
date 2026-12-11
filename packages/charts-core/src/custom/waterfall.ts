/**
 * A waterfall's marks, drawn as a Unovis XY component of our own: per step, a
 * bar from where the running total stood to where the step leaves it, a thin
 * line from each bar's end across to the next bar, and the step's value.
 *
 * Unovis' bars grow from a baseline or stack on each other, and a waterfall's
 * float; its connectors and labels follow the same bars. Drawing them here
 * keeps the three on one geometry.
 *
 * Each step is one group, which is what a step from the keyboard picks out and
 * the readout is placed by. The group carries its kind as a series key
 * (`unovis-series-key`), so the legend's highlight sets back the other kinds.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { VALUE_LABEL_CLASS } from "./bar-labels.js";
import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import type { ChartDatum, ChartWaterfallKind } from "../types.js";

/** One step's bar. */
export interface WaterfallBar {
  /** Unovis' join key: the step's place in the data, so a bar stays itself across updates. */
  key: string;
  /** Its place along the index axis: steps sit at 0, 1, 2… in the data's order. */
  position: number;
  /** Where the running total stood before the step: 0 for a total. */
  start: number;
  /** Where the step leaves it. */
  end: number;
  kind: ChartWaterfallKind;
  colorVar: string;
  /** The value written past the bar's end, or none. */
  label?: string;
  row: ChartDatum;
}

/** A line from one bar's end to the next bar, at the running total between them. */
export interface WaterfallConnector {
  from: number;
  to: number;
  value: number;
}

export interface WaterfallStepsConfigInterface
  extends Partial<XYComponentConfigInterface<WaterfallBar>> {
  /** Values run across and steps down, as on a horizontal bar chart. */
  horizontal?: boolean;
  /** The lines between bars, every step's whether its bar is shown or not. */
  connectors?: readonly WaterfallConnector[];
  /** A bar is never thicker than this, in px. */
  barMaxWidth?: number;
  /** The share of a step's room along the index a bar takes, before the cap. */
  barFraction?: number;
  /** A bar's corners, in px. */
  radius?: number;
  /** The space between a bar's end and its label, in px. */
  labelGap?: number;
  /** The labels' type, for measuring: `600 10px Inter`. */
  labelFont?: string;
  /** Their size in px: a label's height. */
  labelSize?: number;
}

export const WaterfallStepsDefaultConfig: WaterfallStepsConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.position,
  y: (d) => d.end,
  excludeFromDomainCalculation: true,
  horizontal: false,
  connectors: [],
  barMaxWidth: 24,
  barFraction: 0.8,
  radius: 4,
  labelGap: 4,
  labelFont: "600 10px sans-serif",
  labelSize: 10,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  step: "chart__waterfall-step",
  bar: "chart__waterfall-bar",
  connectors: "chart__waterfall-connectors",
  connector: "chart__waterfall-connector",
} as const;

/** Where a bar sits, in px: its edges along the index, and its ends along the value axis. */
interface Box {
  /** Its centre along the index, and its half-width. */
  along: number;
  half: number;
  /** The value axis' px for its start and end. */
  from: number;
  to: number;
}

/** A label's box on screen, to keep labels from overlapping. */
interface LabelBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const round = (v: number) => Math.round(v * 100) / 100;

/** Which way a step's label goes from its bar: past the end the step moved to. A total's, away from 0. */
const rises = (d: WaterfallBar) => (d.kind === "total" ? d.end >= 0 : d.end >= d.start);

export class WaterfallSteps extends XYComponentCore<WaterfallBar, WaterfallStepsConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = WaterfallStepsDefaultConfig as never;

  constructor(config?: WaterfallStepsConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // A label past the bar at the value axis' end hangs over the plot's edge
    // into the room the renderer leaves for it.
    this.clippable = false;
  }

  private scales() {
    const { horizontal } = this.config;
    return {
      value: horizontal ? this.xScale : this.yScale,
      index: horizontal ? this.yScale : this.xScale,
    };
  }

  /** A bar's half-width: a share of the room between steps, never past the cap. */
  private half(): number {
    const { barMaxWidth = 24, barFraction = 0.8 } = this.config;
    const { index } = this.scales();
    const step = Math.abs(index(1) - index(0));
    return Math.min(step * barFraction, barMaxWidth) / 2;
  }

  private box(d: WaterfallBar, half: number, end = d.end): Box {
    const { value, index } = this.scales();
    return { along: index(d.position), half, from: value(d.start), to: value(end) };
  }

  /** A bar's rect: x, y, width and height, whichever way values run. */
  private rect(b: Box) {
    const low = Math.min(b.from, b.to);
    const length = Math.abs(b.to - b.from);
    const across = b.half * 2;
    return this.config.horizontal
      ? { x: round(low), y: round(b.along - b.half), width: round(length), height: round(across) }
      : { x: round(b.along - b.half), y: round(low), width: round(across), height: round(length) };
  }

  /** Where a step's label sits, and its box. */
  private labelAt(d: WaterfallBar, b: Box) {
    const { horizontal, labelGap = 4, labelFont = "", labelSize = 10 } = this.config;
    const up = rises(d);
    // The value axis' px grow down when values run up the page, so the end a
    // rising bar reaches is its smaller px.
    const far = horizontal
      ? up
        ? Math.max(b.from, b.to)
        : Math.min(b.from, b.to)
      : up
        ? Math.min(b.from, b.to)
        : Math.max(b.from, b.to);
    const width = measureTextWidth(d.label ?? "", labelFont);
    if (horizontal) {
      const x = up ? far + labelGap : far - labelGap;
      const box: LabelBox = {
        left: up ? x : x - width,
        right: up ? x + width : x,
        top: b.along - labelSize / 2,
        bottom: b.along + labelSize / 2,
      };
      return { x: round(x), y: round(b.along), up, box };
    }
    const y = up ? far - labelGap : far + labelGap;
    const box: LabelBox = {
      left: b.along - width / 2,
      right: b.along + width / 2,
      top: up ? y - labelSize : y,
      bottom: up ? y : y + labelSize,
    };
    return { x: round(b.along), y: round(y), up, box };
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { horizontal, radius = 4, connectors = [] } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const bars: WaterfallBar[] = this.datamodel.data ?? [];
    const half = this.half();
    const { value, index } = this.scales();

    // The connectors, under the bars: from one bar's far edge to the next's
    // near edge, at the running total between them.
    const lineGroup = this.g
      .selectAll<SVGGElement, number>(`.${S.connectors}`)
      .data([0])
      .join("g")
      .attr("class", S.connectors)
      .lower();
    const ends = (c: WaterfallConnector) => {
      const a = index(c.from);
      const b = index(c.to);
      const dir = Math.sign(b - a) || 1;
      const from = round(a + dir * half);
      const to = round(b - dir * half);
      const at = round(value(c.value));
      return horizontal
        ? { x1: at, x2: at, y1: from, y2: to }
        : { x1: from, x2: to, y1: at, y2: at };
    };
    const lines = lineGroup
      .selectAll<SVGLineElement, WaterfallConnector>(`.${S.connector}`)
      .data(connectors, (c) => `${c.from}`)
      .join(
        (enter) => enter.append("line").attr("class", S.connector).attr("opacity", 0),
        (update) => update,
        (exit) => exit.remove(),
      );
    smartTransition(lines, duration)
      .attr("x1", (c) => ends(c).x1)
      .attr("x2", (c) => ends(c).x2)
      .attr("y1", (c) => ends(c).y1)
      .attr("y2", (c) => ends(c).y2)
      .attr("opacity", 1);

    const groups = this.g
      .selectAll<SVGGElement, WaterfallBar>(`.${S.step}`)
      .data(bars, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.step);
          // A new bar grows from where its step starts.
          g.append("rect")
            .attr("class", S.bar)
            .each((d, i, nodes) => {
              const r = this.rect(this.box(d, half, d.start));
              for (const [k, v] of Object.entries(r)) nodes[i]!.setAttribute(k, `${v}`);
            });
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${d.kind}`)
      // Steps in the data's order, whatever order they joined in.
      .order();

    const rects = groups
      .select<SVGRectElement>(`.${S.bar}`)
      .attr("fill", (d) => d.colorVar)
      .attr("rx", (d) => {
        const r = this.rect(this.box(d, half));
        return round(Math.max(0, Math.min(radius, r.width / 2, r.height / 2)));
      });
    smartTransition(rects, duration)
      .attr("x", (d) => this.rect(this.box(d, half)).x)
      .attr("y", (d) => this.rect(this.box(d, half)).y)
      .attr("width", (d) => this.rect(this.box(d, half)).width)
      .attr("height", (d) => this.rect(this.box(d, half)).height);

    // Each label past its bar's end, in data order; one that would overlap a
    // label already placed is left out. The readout and the table still say it.
    const placed: LabelBox[] = [];
    const overlaps = (a: LabelBox) =>
      placed.some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
    const labelOf = new Map<string, ReturnType<WaterfallSteps["labelAt"]>>();
    for (const d of bars) {
      if (!d.label) continue;
      const at = this.labelAt(d, this.box(d, half));
      if (overlaps(at.box)) continue;
      placed.push(at.box);
      labelOf.set(d.key, at);
    }
    const labels = groups
      .selectAll<SVGTextElement, WaterfallBar>(`.${VALUE_LABEL_CLASS}`)
      .data((d) => (labelOf.has(d.key) ? [d] : []), (d) => d.key)
      .join(
        (enter) =>
          enter
            .append("text")
            .attr("class", VALUE_LABEL_CLASS)
            .attr("x", (d) => labelOf.get(d.key)!.x)
            .attr("y", (d) => labelOf.get(d.key)!.y)
            .style("opacity", 0),
        (update) => update,
        (exit) => exit.remove(),
      )
      .text((d) => d.label ?? "")
      .attr("text-anchor", (d) =>
        horizontal ? (labelOf.get(d.key)!.up ? "start" : "end") : "middle",
      )
      .attr("dominant-baseline", (d) =>
        horizontal ? "central" : labelOf.get(d.key)!.up ? "auto" : "hanging",
      );
    smartTransition(labels, duration)
      .attr("x", (d) => labelOf.get(d.key)!.x)
      .attr("y", (d) => labelOf.get(d.key)!.y)
      .style("opacity", 1);
  }

  /** The step whose bar is nearest a point on screen, along the index axis. */
  stepAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const bars = this.datamodel.data ?? [];
    if (!ctm || !bars.length) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const { horizontal } = this.config;
    const { index } = this.scales();
    // Steps sit at whole positions, so the nearest is the rounded one; past
    // half a step beyond the first or last, there is none.
    const nearest = Math.round(Number(index.invert(horizontal ? at.y : at.x)));
    return bars.find((d) => d.position === nearest)?.position;
  }

  /** A step's drawn group, by its place along the index. */
  stepElement(position: number): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, WaterfallBar>(`.${S.step}`)
        .filter((d) => d.position === position)
        .node() ?? undefined
    );
  }
}
