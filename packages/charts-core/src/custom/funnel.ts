/**
 * A funnel's marks, drawn as a Unovis XY component of our own: per stage, a
 * bar centred on the plot's middle line, a band from the stage before it to
 * it, its value past its bar's end, and the share of the stage before that
 * reached it, in the band.
 *
 * Unovis' bars grow from a baseline, and a funnel's are centred so that the
 * whole narrows like the thing it is named for; the bands and labels follow
 * the same bars. Drawing them here keeps them on one geometry.
 *
 * Each stage is one group, with the band and the rate that lead into it, which
 * is what a step from the keyboard picks out and the readout is placed by.
 *
 * The container gives the component its scales; the renderer gives the
 * container both domains outright, so nothing here takes part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

import { VALUE_LABEL_CLASS } from "./bar-labels.js";
import type { ChartDatum } from "../types.js";

/** One stage's bar. */
export interface FunnelStage {
  /** Unovis' join key: the stage's place in the data, so a bar stays itself across updates. */
  key: string;
  /** Its place along the index axis: stages sit at 0, 1, 2… in the data's order. */
  position: number;
  /** How many reached it, as drawn: 0 or more. */
  size: number;
  /** The size of the stage before it, which its band starts from; none for the first. */
  before?: number;
  colorVar: string;
  /** The value written past the bar's end, or none. */
  label?: string;
  /** The share of the stage before that reached this one, written in the band between them, or none. */
  rate?: string;
  row: ChartDatum;
}

export interface FunnelStagesConfigInterface extends Partial<
  XYComponentConfigInterface<FunnelStage>
> {
  /** Stages run down the plot and bars across: the default for a funnel. */
  horizontal?: boolean;
  /** A bar is never thicker than this, in px. */
  barMaxWidth?: number;
  /** The share of a stage's room along the index a bar takes, before the cap. */
  barFraction?: number;
  /** A bar's corners, in px. */
  radius?: number;
  /** The surface left between a bar and the bands that meet it, in px. */
  gap?: number;
  /** The space between a bar's end and its label, in px. */
  labelGap?: number;
  /** The labels' type, for measuring: `600 10px Inter`. */
  labelFont?: string;
  /** Their size in px: a label's height. */
  labelSize?: number;
}

export const FunnelStagesDefaultConfig: FunnelStagesConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.position,
  y: (d) => d.size,
  excludeFromDomainCalculation: true,
  horizontal: true,
  barMaxWidth: 24,
  barFraction: 0.8,
  radius: 4,
  gap: 2,
  labelGap: 4,
  labelFont: "600 10px sans-serif",
  labelSize: 10,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  stage: "chart__funnel-stage",
  bar: "chart__funnel-bar",
  band: "chart__funnel-band",
  rate: "chart__funnel-rate",
} as const;

/** A label's box on screen, to keep labels from overlapping. */
interface LabelBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const round = (v: number) => Math.round(v * 100) / 100;

export class FunnelStages extends XYComponentCore<FunnelStage, FunnelStagesConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = FunnelStagesDefaultConfig as never;

  constructor(config?: FunnelStagesConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // A label past the widest bar hangs over the plot's edge into the room
    // the renderer leaves for it.
    this.clippable = false;
  }

  private scales() {
    const { horizontal } = this.config;
    return {
      value: horizontal ? this.xScale : this.yScale,
      index: horizontal ? this.yScale : this.xScale,
    };
  }

  /** The room between neighbouring stages' centres, in px. */
  private step(): number {
    const { index } = this.scales();
    return Math.abs(index(1) - index(0));
  }

  /** A bar's half-thickness: a share of the room between stages, never past the cap. */
  private half(): number {
    const { barMaxWidth = 24, barFraction = 0.8 } = this.config;
    return Math.min(this.step() * barFraction, barMaxWidth) / 2;
  }

  /** A size's two ends on the value axis, in px, least first: the bar runs between them. */
  private ends(size: number): [number, number] {
    const { value } = this.scales();
    const a = value(-size / 2);
    const b = value(size / 2);
    return a <= b ? [a, b] : [b, a];
  }

  /** A bar's rect, `length` along the value axis, at `along` on the index. */
  private rect(size: number, along: number, half: number) {
    const [low, high] = this.ends(size);
    return this.config.horizontal
      ? { x: round(low), y: round(along - half), width: round(high - low), height: round(half * 2) }
      : {
          x: round(along - half),
          y: round(low),
          width: round(half * 2),
          height: round(high - low),
        };
  }

  /**
   * The band from the stage before to this one: from the far edge of the one
   * bar to the near edge of the next, a gap's width clear of each, and in
   * from each end by the bar's rounding, so it meets their straight edges. A
   * bar too short to have a straight edge still meets half its length, so two
   * thin stages are joined by a ribbon rather than nothing.
   */
  private band(d: FunnelStage, half: number): string {
    if (d.before === undefined) return "";
    const { horizontal, gap = 2, radius = 4 } = this.config;
    const { index } = this.scales();
    const a = index(d.position - 1);
    const b = index(d.position);
    const dir = Math.sign(b - a) || 1;
    const from = a + dir * (half + gap);
    const to = b - dir * (half + gap);
    // No room between the bars for a band.
    if ((to - from) * dir <= 0) return "";
    const span = (size: number): [number, number] => {
      const [low, high] = this.ends(size);
      const inset = Math.min(radius, (high - low) / 4);
      return [low + inset, high - inset];
    };
    const [l0, r0] = span(d.before);
    const [l1, r1] = span(d.size);
    const at = (v: number, w: number) =>
      horizontal ? `${round(v)},${round(w)}` : `${round(w)},${round(v)}`;
    return `M${at(l0, from)}L${at(r0, from)}L${at(r1, to)}L${at(l1, to)}Z`;
  }

  /** Where a stage's value sits, past its bar's far end, and its box. */
  private labelAt(d: FunnelStage, along: number) {
    const { horizontal, labelGap = 4, labelFont = "", labelSize = 10 } = this.config;
    const [low, high] = this.ends(d.size);
    const width = measureTextWidth(d.label ?? "", labelFont);
    if (horizontal) {
      const x = high + labelGap;
      const box: LabelBox = {
        left: x,
        right: x + width,
        top: along - labelSize / 2,
        bottom: along + labelSize / 2,
      };
      return { x: round(x), y: round(along), box };
    }
    // Values run up the page: the bar's top is its smaller px.
    const y = low - labelGap;
    const box: LabelBox = {
      left: along - width / 2,
      right: along + width / 2,
      top: y - labelSize,
      bottom: y,
    };
    return { x: round(along), y: round(y), box };
  }

  /** Where a stage's rate sits, centred in the gap before it, or nowhere when it does not fit there. */
  private rateAt(d: FunnelStage, half: number) {
    if (!d.rate || d.before === undefined) return undefined;
    const { horizontal, labelFont = "", labelSize = 10, labelGap = 4 } = this.config;
    const { value, index } = this.scales();
    const room = this.step() - half * 2;
    const width = measureTextWidth(d.rate, labelFont);
    if (room < (horizontal ? labelSize : width) + labelGap) return undefined;
    const between = (index(d.position - 1) + index(d.position)) / 2;
    const middle = value(0);
    return horizontal
      ? { x: round(middle), y: round(between) }
      : { x: round(between), y: round(middle) };
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { horizontal, radius = 4 } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const stages: FunnelStage[] = this.datamodel.data ?? [];
    const half = this.half();
    const { index } = this.scales();

    const groups = this.g
      .selectAll<SVGGElement, FunnelStage>(`.${S.stage}`)
      .data(stages, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.stage);
          // Under the bar: the band that leads into it.
          g.append("path").attr("class", S.band).attr("opacity", 0);
          // A new bar grows out from the middle line.
          g.append("rect")
            .attr("class", S.bar)
            .each((d, i, nodes) => {
              const r = this.rect(0, index(d.position), half);
              for (const [k, v] of Object.entries(r)) nodes[i]!.setAttribute(k, `${v}`);
            });
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      // Stages in the data's order, whatever order they joined in.
      .order();

    const bands = groups.select<SVGPathElement>(`.${S.band}`).attr("fill", (d) => d.colorVar);
    smartTransition(bands, duration)
      .attr("d", (d) => this.band(d, half))
      .attr("opacity", 1);

    const rects = groups
      .select<SVGRectElement>(`.${S.bar}`)
      .attr("fill", (d) => d.colorVar)
      .attr("rx", (d) => {
        const r = this.rect(d.size, index(d.position), half);
        return round(Math.max(0, Math.min(radius, r.width / 2, r.height / 2)));
      });
    smartTransition(rects, duration)
      .attr("x", (d) => this.rect(d.size, index(d.position), half).x)
      .attr("y", (d) => this.rect(d.size, index(d.position), half).y)
      .attr("width", (d) => this.rect(d.size, index(d.position), half).width)
      .attr("height", (d) => this.rect(d.size, index(d.position), half).height);

    // Each value past its bar's end, in data order; one that would overlap a
    // label already placed is left out. The readout and the table still say it.
    const placed: LabelBox[] = [];
    const overlaps = (a: LabelBox) =>
      placed.some(
        (b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top,
      );
    const labelOf = new Map<string, ReturnType<FunnelStages["labelAt"]>>();
    for (const d of stages) {
      if (!d.label) continue;
      const at = this.labelAt(d, index(d.position));
      if (overlaps(at.box)) continue;
      placed.push(at.box);
      labelOf.set(d.key, at);
    }
    const labels = groups
      .selectAll<SVGTextElement, FunnelStage>(`.${VALUE_LABEL_CLASS}`)
      .data(
        (d) => (labelOf.has(d.key) ? [d] : []),
        (d) => d.key,
      )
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
      .attr("text-anchor", horizontal ? "start" : "middle")
      .attr("dominant-baseline", horizontal ? "central" : "auto");
    smartTransition(labels, duration)
      .attr("x", (d) => labelOf.get(d.key)!.x)
      .attr("y", (d) => labelOf.get(d.key)!.y)
      .style("opacity", 1);

    // Each rate centred in the band before its stage, where it fits.
    const rateOf = new Map(stages.map((d) => [d.key, this.rateAt(d, half)] as const));
    const rates = groups
      .selectAll<SVGTextElement, FunnelStage>(`.${S.rate}`)
      .data(
        (d) => (rateOf.get(d.key) ? [d] : []),
        (d) => d.key,
      )
      .join(
        (enter) =>
          enter
            .append("text")
            .attr("class", S.rate)
            .attr("x", (d) => rateOf.get(d.key)!.x)
            .attr("y", (d) => rateOf.get(d.key)!.y)
            .style("opacity", 0),
        (update) => update,
        (exit) => exit.remove(),
      )
      .text((d) => d.rate ?? "")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central");
    smartTransition(rates, duration)
      .attr("x", (d) => rateOf.get(d.key)!.x)
      .attr("y", (d) => rateOf.get(d.key)!.y)
      .style("opacity", 1);
  }

  /** The stage whose bar is nearest a point on screen, along the index axis. */
  stageAt(clientX: number, clientY: number): number | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    const stages = this.datamodel.data ?? [];
    if (!ctm || !stages.length) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    const { horizontal } = this.config;
    const { index } = this.scales();
    // Stages sit at whole positions, so the nearest is the rounded one; past
    // half a step beyond the first or last, there is none.
    const nearest = Math.round(Number(index.invert(horizontal ? at.y : at.x)));
    return stages.find((d) => d.position === nearest)?.position;
  }

  /** A stage's drawn group, by its place along the index. */
  stageElement(position: number): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, FunnelStage>(`.${S.stage}`)
        .filter((d) => d.position === position)
        .node() ?? undefined
    );
  }
}
