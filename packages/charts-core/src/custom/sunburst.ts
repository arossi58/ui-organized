/**
 * A sunburst, drawn as a Unovis component of our own.
 *
 * Unovis has NestedDonut, which lays out the same d3 `partition`, but from
 * layer accessors of one depth, as its Treemap does, so a hierarchy whose
 * leaves sit at different depths, or a parent worth more than its children,
 * needs filler rows. Its labels along a ring never turn, so on the lower half
 * they read upside down; it picks their colour from a brightness test against
 * two fixed colours, not the chart's tokens; and its arcs' classes end in
 * `-segment`, which the donut's rules in `vis.css` also match. This draws the
 * partition from the hierarchy as it is.
 *
 * One ring per level, the top-level branches innermost, round a hole: each
 * arc in its branch's colour, so a branch reads as one colour made of parts,
 * with 2px of surface between neighbouring arcs and rings, drawn as each
 * arc's stroke. A parent worth more than its children leaves the rest of its
 * sweep empty in the rings outside it.
 *
 * A name is written in its arc where it fits whole: along the ring where the
 * arc is long enough, across it where the ring is deep enough, each turned to
 * read left to right, and otherwise not at all.
 *
 * Each node is one group in a flat list, with `unovis-series-key` naming its
 * branch, so the legend's isolate and a step's highlight are classes on it.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import { partition, type HierarchyRectangularNode } from "d3-hierarchy";
import { arc } from "d3-shape";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import { markHierarchy, type HierarchyMark, type MarkBox } from "./hierarchy-nodes.js";

export interface SunburstArcsConfigInterface extends ComponentConfigInterface {
  /** What the whole circle is worth: the visible total, any part of it no node holds left empty. */
  total?: number;
  /** The hole's radius, as a share of the whole radius. */
  hole?: number;
  /** The room between an arc's edges and its label, in px. */
  padding?: number;
  /** The name's type, for measuring: `600 10px Inter`. */
  labelFont?: string;
  /** Its size in px: a line's height. */
  labelSize?: number;
}

export const SunburstArcsDefaultConfig: SunburstArcsConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  total: 0,
  hole: 0.3,
  padding: 4,
  labelFont: "600 10px sans-serif",
  labelSize: 10,
};

/**
 * The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed.
 * Exported apart from the class: a renderer that read them off the class at
 * its top level would keep the class in every bundle, used or not.
 */
export const SUNBURST_SELECTORS = {
  node: "chart__sunburst-node",
  arc: "chart__sunburst-arc",
  label: "chart__sunburst-label",
} as const;
const S = SUNBURST_SELECTORS;

type ArcNode = HierarchyRectangularNode<MarkBox>;

/** An arc's place: its sweep, clockwise from 12 o'clock in radians, and its ring. */
interface ArcGeometry {
  a0: number;
  a1: number;
  r0: number;
  r1: number;
}

/** Where a node's name goes, if anywhere: its centre and its turn, in degrees. */
interface Placed {
  x: number;
  y: number;
  rotate: number;
}

const TAU = Math.PI * 2;
const round = (v: number) => Math.round(v * 100) / 100;
const markOf = (d: ArcNode) => d.data.mark!;
/** An arc's path. A function, not a generator made up front, so an unused sunburst costs nothing. */
const arcPath = (g: ArcGeometry) =>
  arc<ArcGeometry>()
    .startAngle((d) => d.a0)
    .endAngle((d) => d.a1)
    .innerRadius((d) => d.r0)
    .outerRadius((d) => d.r1)(g);

/** Each arc's geometry as last drawn, so the next draw tweens from it. */
const drawn = new WeakMap<Element, ArcGeometry>();

/**
 * Whether a box centred on an arc's middle lies whole inside the arc, `pad`
 * in from every edge. `radial` and `tangential` are its half extents along
 * the radius and across it.
 */
function fitsInArc(g: ArcGeometry, radial: number, tangential: number, pad: number): boolean {
  const middle = (g.r0 + g.r1) / 2;
  const half = (g.a1 - g.a0) / 2;
  for (const along of [-radial, radial]) {
    for (const across of [-tangential, tangential]) {
      const r = Math.hypot(middle + along, across);
      if (r < g.r0 + pad || r > g.r1 - pad) return false;
      // Its angle off the arc's middle, as a length at its own radius.
      const off = Math.abs(Math.atan2(across, middle + along)) * r;
      if (half < Math.PI && off > half * r - pad) return false;
    }
  }
  return true;
}

export class SunburstArcs extends ComponentCore<HierarchyMark[], SunburstArcsConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = SunburstArcsDefaultConfig;

  /** Every node's group, in one flat list, about the circle's centre. */
  private readonly nodeGroup;

  constructor(config?: SunburstArcsConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    this.nodeGroup = this.g.append("g");
  }

  /** Every node but the root, with its ring worked out from the component's box. */
  private layout(): { nodes: ArcNode[]; geometry: (d: ArcNode) => ArcGeometry } {
    const { total = 0, hole = 0.3 } = this.config;
    const marks: HierarchyMark[] = this.datamodel.data ?? [];
    const root = partition<MarkBox>().size([TAU, 1])(markHierarchy(marks, total));
    const radius = Math.max(0, Math.min(this._width, this._height) / 2);
    const inner = radius * hole;
    const ring = root.height > 0 ? (radius - inner) / root.height : 0;
    const geometry = (d: ArcNode): ArcGeometry => ({
      a0: d.x0,
      a1: d.x1,
      r0: inner + (d.depth - 1) * ring,
      r1: inner + d.depth * ring,
    });
    // Each parent before its children, in the table's order.
    const nodes: ArcNode[] = [];
    root.eachBefore((n) => {
      if (n.depth > 0) nodes.push(n);
    });
    return { nodes, geometry };
  }

  /** Where a node's name fits, along its ring or across it, if anywhere. */
  private place(d: ArcNode, g: ArcGeometry): Placed | undefined {
    const { padding = 4, labelFont = "", labelSize = 10 } = this.config;
    const mark = markOf(d);
    if (!mark.label || g.a1 <= g.a0) return undefined;
    const width = measureTextWidth(mark.label, labelFont);
    const middle = (g.r0 + g.r1) / 2;
    const angle = (g.a0 + g.a1) / 2;
    const degrees = (angle * 180) / Math.PI;
    const at = { x: round(middle * Math.sin(angle)), y: round(-middle * Math.cos(angle)) };
    // Along the ring: upright on the top half, turned over on the bottom.
    if (fitsInArc(g, labelSize / 2, width / 2, padding)) {
      const turn = degrees > 90 && degrees < 270 ? degrees - 180 : degrees;
      return { ...at, rotate: round(turn > 180 ? turn - 360 : turn) };
    }
    // Across it, reading outwards on the right half and inwards on the left.
    if (fitsInArc(g, width / 2, labelSize / 2, padding)) {
      return { ...at, rotate: round(degrees < 180 ? degrees - 90 : degrees - 270) };
    }
    return undefined;
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const duration = customDuration ?? this.config.duration ?? 0;
    const { nodes, geometry } = this.layout();
    const shapes = new Map(nodes.map((d) => [markOf(d).key, geometry(d)] as const));
    const shape = (d: ArcNode) => shapes.get(markOf(d).key)!;
    const placed = new Map(nodes.map((d) => [markOf(d).key, this.place(d, shape(d))] as const));
    const at = (d: ArcNode) => placed.get(markOf(d).key);

    this.nodeGroup.attr("transform", `translate(${this._width / 2},${this._height / 2})`);

    const groups = this.nodeGroup
      .selectAll<SVGGElement, ArcNode>(`.${S.node}`)
      .data(nodes, (d) => markOf(d).key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.node);
          // A new arc fades in where it lands.
          g.append("path")
            .attr("class", S.arc)
            .attr("d", function (d) {
              drawn.set(this, shape(d));
              return arcPath(shape(d)) ?? "";
            })
            .style("opacity", 0);
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${markOf(d).branch}`)
      .order();

    const paths = groups
      .select<SVGPathElement>(`.${S.arc}`)
      .attr("fill", (d) => markOf(d).colorVar);
    if (duration) {
      // Tweened by angle and radius, so an arc sweeps round the ring rather
      // than morphing point by point.
      paths
        .transition()
        .duration(duration)
        .style("opacity", 1)
        .attrTween("d", function (d) {
          const from = drawn.get(this) ?? shape(d);
          const to = shape(d);
          drawn.set(this, to);
          const mix = (a: number, b: number, t: number) => a + (b - a) * t;
          return (t) =>
            arcPath({
              a0: mix(from.a0, to.a0, t),
              a1: mix(from.a1, to.a1, t),
              r0: mix(from.r0, to.r0, t),
              r1: mix(from.r1, to.r1, t),
            }) ?? "";
        });
    } else {
      paths.style("opacity", 1).attr("d", function (d) {
        drawn.set(this, shape(d));
        return arcPath(shape(d)) ?? "";
      });
    }

    // Each name where `place` fitted it, and none where it didn't.
    const transform = (d: ArcNode) => {
      const p = at(d)!;
      return `translate(${p.x},${p.y}) rotate(${p.rotate})`;
    };
    const texts = groups
      .selectAll<SVGTextElement, ArcNode>(`.${S.label}`)
      .data(
        (d) => (at(d) ? [d] : []),
        (d) => markOf(d).key,
      )
      .join((enter) =>
        enter
          .append("text")
          .attr("class", S.label)
          .attr("transform", transform)
          .style("opacity", 0),
      )
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .text((d) => markOf(d).label ?? "");
    smartTransition(texts, duration).attr("transform", transform).style("opacity", 1);
  }

  /** A node's group, by its key. */
  nodeElement(key: string): SVGGElement | undefined {
    return (
      this.nodeGroup
        .selectAll<SVGGElement, ArcNode>(`.${S.node}`)
        .filter((d) => markOf(d).key === key)
        .node() ?? undefined
    );
  }

  /** The groups of a node and everything under it. */
  subtreeElements(key: string): SVGGElement[] {
    return this.nodeGroup
      .selectAll<SVGGElement, ArcNode>(`.${S.node}`)
      .filter((d) => d.ancestors().some((a) => a.data.mark?.key === key))
      .nodes();
  }
}
