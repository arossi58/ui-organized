/**
 * A distribution chart's marks, drawn as a Unovis XY component of our own: per
 * group, a box plot, a violin, a ridge or a swarm of dots, each from the
 * numbers the table gives (`stats/quantile.ts`, `stats/kde.ts`,
 * `stats/dodge.ts`).
 *
 * Unovis 1.8.1 has a Boxplot, which takes quartiles and whiskers as given, but
 * it draws no dot for a value past the whiskers, and nothing in Unovis draws a
 * violin, a ridge or a swarm. One component for the four keeps one geometry
 * for a group's column (its centre and its room), which the marks, the
 * pointer and the readout's place all read.
 *
 * - Box, violin and beeswarm stand upright: groups across, values up.
 * - Ridgeline lays each group's ridge along a row: values across, a row per
 *   group down the plot, each ridge rising into the row above it.
 *
 * Each group is one SVG group, which a step from the keyboard picks out and
 * the readout is placed by. The container gives the component its scales; the
 * renderer gives the container both domains outright, so nothing here takes
 * part in them.
 */
import { XYComponentCore } from "@unovis/ts/core/xy-component";
import type { XYComponentConfigInterface } from "@unovis/ts/core/xy-component/config";
import { smartTransition } from "@unovis/ts/utils/d3";

import { dodge } from "../stats/dodge.js";
import type { DensityPoint } from "../stats/kde.js";
import type { BoxSummary } from "../stats/quantile.js";
import type { ChartDistributionVariant } from "../types.js";

/** One value of a group, drawn as a dot in a beeswarm. */
export interface DistributionDot {
  /** Its row's place in the data: unique across the chart, so a dot stays itself across updates. */
  key: string;
  value: number;
  /** Its row's place in the data. */
  row: number;
}

/** One group's marks. */
export interface DistributionGroupMarks {
  /** Unovis' join key: the group's place, so its marks stay themselves across updates. */
  key: string;
  /** Its place along the index axis: groups sit at 0, 1, 2… in the order they first appear. */
  position: number;
  /** Its five numbers, whiskers and outliers; none for a group with no values. */
  summary: BoxSummary | null;
  /** Its smoothed density along the value axis, for a violin or a ridge. */
  density?: readonly DensityPoint[];
  /** Each of its values, for a beeswarm, in the data's order. */
  dots?: readonly DistributionDot[];
  colorVar: string;
}

export interface DistributionMarksConfigInterface extends Partial<
  XYComponentConfigInterface<DistributionGroupMarks>
> {
  variant?: ChartDistributionVariant;
  /** The highest density any group reaches: violins and ridges share one scale, so each encloses the same area. */
  densityMax?: number;
  /** A box is never wider than this, in px. */
  boxMaxWidth?: number;
  /** A violin is never wider than this, in px. */
  violinMaxWidth?: number;
  /** The share of a group's room a box, a violin or a swarm takes, before its cap. */
  bandFraction?: number;
  /** A box's corners, in px. */
  radius?: number;
  /** A violin's box, from the first quartile to the third, in px across. */
  innerWidth?: number;
  /** A beeswarm's dot, and a box plot's outlier, in px. */
  dotRadius?: number;
  /** The surface left between two dots, in px. */
  dotPadding?: number;
  /** How tall the highest ridge rises, in rows: past 1, ridges overlap the row above. */
  ridgeHeight?: number;
}

export const DistributionMarksDefaultConfig: DistributionMarksConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  id: (d) => d.key,
  x: (d) => d.position,
  y: (d) => d.summary?.median ?? 0,
  excludeFromDomainCalculation: true,
  variant: "box",
  densityMax: 1,
  boxMaxWidth: 32,
  violinMaxWidth: 64,
  bandFraction: 0.6,
  radius: 2,
  innerWidth: 4,
  dotRadius: 4,
  dotPadding: 1,
  ridgeHeight: 1.5,
};

/** The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed. */
const S = {
  group: "chart__distribution-group",
  box: "chart__distribution-box",
  median: "chart__distribution-median",
  whisker: "chart__distribution-whisker",
  outlier: "chart__distribution-outlier",
  violin: "chart__distribution-violin",
  inner: "chart__distribution-inner",
  ridgeBack: "chart__distribution-ridge-back",
  ridge: "chart__distribution-ridge",
  ridgeLine: "chart__distribution-ridge-line",
  dot: "chart__distribution-dot",
} as const;

/** A dot where it is drawn, in the component's own coordinates. */
interface PlacedDot {
  group: number;
  dot: DistributionDot;
  x: number;
  y: number;
}

const round = (v: number) => Math.round(v * 100) / 100;
const EMPTY_PATH = "M0,0";

export class DistributionMarks extends XYComponentCore<
  DistributionGroupMarks,
  DistributionMarksConfigInterface
> {
  static selectors = S;
  protected override _defaultConfig = DistributionMarksDefaultConfig as never;
  /** Where each dot was last drawn, for the pointer to find the nearest. */
  private placed: PlacedDot[] = [];

  constructor(config?: DistributionMarksConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    // A dot or a whisker's cap on the value axis' end reaches past it.
    this.clippable = false;
  }

  private get ridge(): boolean {
    return this.config.variant === "ridgeline";
  }

  private scales() {
    return this.ridge
      ? { value: this.xScale, index: this.yScale }
      : { value: this.yScale, index: this.xScale };
  }

  /** The room between neighbouring groups' centres, in px. */
  private step(): number {
    const { index } = this.scales();
    return Math.abs(index(1) - index(0));
  }

  /** Half the width a mark capped at `max` takes in its group's room. */
  private half(max: number): number {
    const { bandFraction = 0.6 } = this.config;
    return Math.min(this.step() * bandFraction, max) / 2;
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { variant = "box" } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const groups: DistributionGroupMarks[] = this.datamodel.data ?? [];
    this.placed = [];

    this.g
      .selectAll<SVGGElement, DistributionGroupMarks>(`.${S.group}`)
      .data(groups, (d) => d.key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.group);
          if (variant === "box") {
            g.append("path").attr("class", S.whisker);
            g.append("rect").attr("class", S.box);
            g.append("line").attr("class", S.median);
          } else if (variant === "violin") {
            g.append("path").attr("class", S.violin);
            g.append("rect").attr("class", S.inner);
            g.append("circle").attr("class", S.median);
          } else if (variant === "ridgeline") {
            g.append("path").attr("class", S.ridgeBack);
            g.append("path").attr("class", S.ridge);
            g.append("path").attr("class", S.ridgeLine);
          }
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      // Groups in their order, so a lower ridge covers the one above it.
      .order();

    if (variant === "box") this.renderBoxes(duration);
    else if (variant === "violin") this.renderViolins(duration);
    else if (variant === "ridgeline") this.renderRidges(duration);
    // A box plot's outliers and a beeswarm's values are dots, dodged aside.
    if (variant === "box" || variant === "beeswarm") this.renderDots(duration);
  }

  /** The groups as drawn, each with its marks' data bound. */
  private groups() {
    return this.g.selectAll<SVGGElement, DistributionGroupMarks>(`.${S.group}`);
  }

  private renderBoxes(duration: number): void {
    const groups = this.groups();
    const { boxMaxWidth = 32, radius = 2 } = this.config;
    const { value, index } = this.scales();
    const h = this.half(boxMaxWidth);
    const box = (d: DistributionGroupMarks) => {
      const s = d.summary;
      const c = index(d.position);
      if (!s) return { x: c, y: 0, width: 0, height: 0 };
      const top = value(s.q3);
      const bottom = value(s.q1);
      return {
        x: round(c - h),
        y: round(Math.min(top, bottom)),
        width: round(h * 2),
        height: round(Math.abs(bottom - top)),
      };
    };
    const rects = groups
      .select<SVGRectElement>(`.${S.box}`)
      .attr("fill", (d) => d.colorVar)
      .attr("stroke", (d) => d.colorVar)
      .attr("rx", (d) => round(Math.max(0, Math.min(radius, box(d).height / 2, h))));
    smartTransition(rects, duration)
      .attr("x", (d) => box(d).x)
      .attr("y", (d) => box(d).y)
      .attr("width", (d) => box(d).width)
      .attr("height", (d) => box(d).height);

    const medians = groups.select<SVGLineElement>(`.${S.median}`).attr("stroke", (d) => d.colorVar);
    smartTransition(medians, duration)
      .attr("x1", (d) => round(index(d.position) - h))
      .attr("x2", (d) => round(index(d.position) + h))
      .attr("y1", (d) => round(d.summary ? value(d.summary.median) : 0))
      .attr("y2", (d) => round(d.summary ? value(d.summary.median) : 0))
      .style("opacity", (d) => (d.summary ? 1 : 0));

    // From each quartile out to the furthest value within reach, with a cap
    // half the box's width at each end.
    const whisker = (d: DistributionGroupMarks) => {
      const s = d.summary;
      if (!s) return EMPTY_PATH;
      const c = round(index(d.position));
      const cap = h / 2;
      const low = round(value(s.lowerWhisker));
      const high = round(value(s.upperWhisker));
      return (
        `M${c},${low}V${round(value(s.q1))}M${c},${round(value(s.q3))}V${high}` +
        `M${round(c - cap)},${low}H${round(c + cap)}M${round(c - cap)},${high}H${round(c + cap)}`
      );
    };
    const whiskers = groups
      .select<SVGPathElement>(`.${S.whisker}`)
      .attr("stroke", (d) => d.colorVar);
    smartTransition(whiskers, duration).attr("d", whisker);
  }

  private renderViolins(duration: number): void {
    const groups = this.groups();
    const { violinMaxWidth = 64, densityMax = 1, innerWidth = 4 } = this.config;
    const { value, index } = this.scales();
    const h = this.half(violinMaxWidth);
    const scale = densityMax > 0 ? h / densityMax : 0;
    // The density mirrored either side of the group's centre: down one side
    // and back up the other.
    const shape = (d: DistributionGroupMarks) => {
      const points = d.density ?? [];
      if (points.length < 2) return EMPTY_PATH;
      const c = index(d.position);
      const right = points.map((p) => `${round(c + p.density * scale)},${round(value(p.x))}`);
      const left = points
        .map((p) => `${round(c - p.density * scale)},${round(value(p.x))}`)
        .reverse();
      return `M${right.join("L")}L${left.join("L")}Z`;
    };
    const violins = groups
      .select<SVGPathElement>(`.${S.violin}`)
      .attr("fill", (d) => d.colorVar)
      .attr("stroke", (d) => d.colorVar);
    smartTransition(violins, duration).attr("d", shape);

    // Inside: a narrow box from the first quartile to the third, and the
    // median as a hollow dot on it.
    const inner = (d: DistributionGroupMarks) => {
      const s = d.summary;
      const c = index(d.position);
      if (!s) return { x: c, y: 0, height: 0 };
      const top = value(s.q3);
      const bottom = value(s.q1);
      return {
        x: round(c - innerWidth / 2),
        y: round(Math.min(top, bottom)),
        height: round(Math.abs(bottom - top)),
      };
    };
    const inners = groups
      .select<SVGRectElement>(`.${S.inner}`)
      .attr("fill", (d) => d.colorVar)
      .attr("width", innerWidth)
      .attr("rx", innerWidth / 2);
    smartTransition(inners, duration)
      .attr("x", (d) => inner(d).x)
      .attr("y", (d) => inner(d).y)
      .attr("height", (d) => inner(d).height);

    const medians = groups
      .select<SVGCircleElement>(`.${S.median}`)
      .attr("stroke", (d) => d.colorVar)
      .attr("r", innerWidth / 2 + 1);
    smartTransition(medians, duration)
      .attr("cx", (d) => round(index(d.position)))
      .attr("cy", (d) => round(d.summary ? value(d.summary.median) : 0))
      .style("opacity", (d) => (d.summary ? 1 : 0));
  }

  private renderRidges(duration: number): void {
    const groups = this.groups();
    const { densityMax = 1, ridgeHeight = 1.5 } = this.config;
    const { value, index } = this.scales();
    const rise = densityMax > 0 ? (ridgeHeight * this.step()) / densityMax : 0;
    const points = (d: DistributionGroupMarks) => {
      const base = index(d.position);
      return (d.density ?? []).map((p) => ({
        x: round(value(p.x)),
        y: round(base - p.density * rise),
      }));
    };
    // Each ridge rises from its row's baseline; its edge is the line on top.
    const area = (d: DistributionGroupMarks) => {
      const ps = points(d);
      if (ps.length < 2) return EMPTY_PATH;
      const base = round(index(d.position));
      return `M${ps[0]!.x},${base}L${ps.map((p) => `${p.x},${p.y}`).join("L")}L${ps[ps.length - 1]!.x},${base}Z`;
    };
    const line = (d: DistributionGroupMarks) => {
      const ps = points(d);
      return ps.length < 2 ? EMPTY_PATH : `M${ps.map((p) => `${p.x},${p.y}`).join("L")}`;
    };
    // Under each ridge, a fill in the surface colour, so the ridge in front
    // hides the one behind rather than mixing with it.
    smartTransition(groups.select<SVGPathElement>(`.${S.ridgeBack}`), duration).attr("d", area);
    const fills = groups.select<SVGPathElement>(`.${S.ridge}`).attr("fill", (d) => d.colorVar);
    smartTransition(fills, duration).attr("d", area);
    const lines = groups
      .select<SVGPathElement>(`.${S.ridgeLine}`)
      .attr("stroke", (d) => d.colorVar);
    smartTransition(lines, duration).attr("d", line);
  }

  /**
   * A beeswarm's values, or a box plot's outliers: a dot each, at its value,
   * moved aside from the group's centre only as far as it must be to clear
   * the dots before it (`dodge`). A swarm wider than its group's room is
   * drawn narrower, its dots overlapping, rather than into its neighbours'.
   */
  private renderDots(duration: number): void {
    const groups = this.groups();
    const { variant, dotRadius = 4, dotPadding = 1, bandFraction = 0.6 } = this.config;
    const { value, index } = this.scales();
    const room = Math.max(0, (this.step() * Math.max(bandFraction, 0.9)) / 2 - dotRadius);
    const placedOf = new Map<string, PlacedDot>();
    for (const d of groups.data()) {
      const dots =
        variant === "beeswarm"
          ? (d.dots ?? [])
          : (d.summary?.outliers ?? []).map((v, i) => ({
              key: `${d.key}:${i}`,
              value: v,
              row: -1,
            }));
      const along = dots.map((dot) => value(dot.value));
      const offsets = dodge(along, { radius: dotRadius, padding: dotPadding });
      const reach = Math.max(0, ...offsets.map((o) => Math.abs(o)));
      const squeeze = reach > room ? room / reach : 1;
      const c = index(d.position);
      dots.forEach((dot, i) => {
        const placed = {
          group: d.position,
          dot,
          x: round(c + offsets[i]! * squeeze),
          y: round(along[i]!),
        };
        placedOf.set(dot.key, placed);
        this.placed.push(placed);
      });
    }

    const circles = groups
      .selectAll<SVGCircleElement, DistributionDot>(
        `.${variant === "beeswarm" ? S.dot : S.outlier}`,
      )
      .data(
        (d) =>
          variant === "beeswarm"
            ? [...(d.dots ?? [])]
            : (d.summary?.outliers ?? []).map((v, i) => ({
                key: `${d.key}:${i}`,
                value: v,
                row: -1,
              })),
        (dot) => dot.key,
      )
      .join(
        (enter) =>
          enter
            .append("circle")
            .attr("class", variant === "beeswarm" ? S.dot : S.outlier)
            .attr("cx", (dot) => placedOf.get(dot.key)?.x ?? 0)
            .attr("cy", (dot) => placedOf.get(dot.key)?.y ?? 0),
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr("r", dotRadius);
    // A dot takes its group's colour.
    groups.each(function (d) {
      for (const el of this.querySelectorAll(`.${S.dot}, .${S.outlier}`))
        el.setAttribute("fill", d.colorVar);
    });
    smartTransition(circles, duration)
      .attr("cx", (dot) => placedOf.get(dot.key)?.x ?? 0)
      .attr("cy", (dot) => placedOf.get(dot.key)?.y ?? 0);
  }

  /** The point on screen, in the component's own coordinates. */
  private local(clientX: number, clientY: number): DOMPoint | undefined {
    const ctm = this.g.node()?.getScreenCTM();
    if (!ctm) return undefined;
    return new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
  }

  /**
   * The group whose column (or row, for ridges) a point on screen is in,
   * anywhere along it. A ridge rises into the row above, so the space
   * between two baselines is the lower ridge's.
   */
  groupAt(clientX: number, clientY: number): number | undefined {
    const groups = this.datamodel.data ?? [];
    const at = this.local(clientX, clientY);
    if (!at || !groups.length) return undefined;
    const { index } = this.scales();
    const along = Number(index.invert(this.ridge ? at.y : at.x));
    if (!Number.isFinite(along)) return undefined;
    const last = groups.length - 1;
    if (this.ridge) {
      const { ridgeHeight = 1.5 } = this.config;
      if (along < -ridgeHeight || along > last + 0.5) return undefined;
      return Math.min(last, Math.max(0, Math.ceil(along - 1e-9)));
    }
    const nearest = Math.round(along);
    return groups.find((d) => d.position === nearest)?.position;
  }

  /** The dot nearest a point on screen within `reach` px of its edge, for a beeswarm's readout. */
  dotAt(
    clientX: number,
    clientY: number,
    reach: number,
  ): { group: number; dot: DistributionDot } | undefined {
    const at = this.local(clientX, clientY);
    if (!at) return undefined;
    const { dotRadius = 4 } = this.config;
    let best: PlacedDot | undefined;
    let bestDistance = reach + dotRadius;
    for (const p of this.placed) {
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < bestDistance) {
        best = p;
        bestDistance = distance;
      }
    }
    return best && { group: best.group, dot: best.dot };
  }

  /** A group's drawn SVG group, by its place. */
  groupElement(position: number): SVGGElement | undefined {
    return (
      this.g
        .selectAll<SVGGElement, DistributionGroupMarks>(`.${S.group}`)
        .filter((d) => d.position === position)
        .node() ?? undefined
    );
  }

  /** A beeswarm dot's circle, by its key. */
  dotElement(key: string): SVGCircleElement | undefined {
    return (
      this.g
        .selectAll<SVGCircleElement, DistributionDot>(`.${S.dot}`)
        .filter((d) => d.key === key)
        .node() ?? undefined
    );
  }
}
