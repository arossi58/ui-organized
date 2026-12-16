/**
 * A network, drawn as a Unovis component of our own.
 *
 * The renderer lays the nodes out once, with d3-force, in a space of its own
 * (`renderers/network.ts`); this fits that space to the size the
 * SingleContainer gives, stretched to fill it, and draws a line per link
 * under a dot per node. Like `Geo`, it subclasses `ComponentCore`, so the
 * container sizes it and destroying the container destroys it.
 *
 * Names go where they fit: the best-linked nodes first, each on its dot's
 * outer side (right in the plot's right half, left in its left), clear of the
 * links where it can be, else on the inner side, else left out, so no name
 * overlaps another or a dot. The layout is narrowed to make room for the outer
 * names. The readout and the table give every name.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";

/** One node, where the layout put it. */
export interface NetworkNode {
  /** Its id: unique, and what its label says. */
  id: string;
  /** Its place among the nodes drawn: the keyboard's step. */
  step: number;
  /** Its group's colour. */
  colorVar: string;
  /** How many links it has. Better-linked nodes are named first. */
  degree: number;
  /** In the layout's own space. */
  x: number;
  y: number;
}

/** One link between two drawn nodes. */
export interface NetworkEdge {
  /** Unique: the link's row. */
  key: string;
  source: NetworkNode;
  target: NetworkNode;
  /** Its width in px. */
  width: number;
}

export interface NetworkConfigInterface extends ComponentConfigInterface {
  edges?: readonly NetworkEdge[];
  /** The layout's whole extent, hidden nodes too, so hiding a group moves nothing. */
  extent?: { x0: number; y0: number; x1: number; y1: number };
  /** Every node, hidden ones too, whose name the layout makes room for, for the same reason. */
  every?: readonly NetworkNode[];
  /** The labels' font, as canvas takes it, for measuring them. */
  labelFont?: string;
  /** The labels' size in px. */
  labelSize?: number;
  /** Space between a dot and its name, in px. */
  gap?: number;
  /** A dot's radius, in px. */
  radius?: number;
}

export const NetworkDefaultConfig: NetworkConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  edges: [],
  extent: { x0: 0, y0: 0, x1: 0, y1: 0 },
  labelFont: "10px sans-serif",
  labelSize: 10,
  gap: 4,
  radius: 5,
};

/** A node as drawn, in the plot's px. */
export interface NetworkPlaced {
  node: NetworkNode;
  x: number;
  y: number;
  /** Its name, or `""` where it didn't fit. */
  text: string;
  side: "left" | "right";
}

/** The stylesheet's hooks (`styles/custom.css`). */
const S = {
  root: "chart__network",
  links: "chart__network-links",
  link: "chart__network-link",
  nodes: "chart__network-nodes",
  node: "chart__network-node",
  dot: "chart__network-dot",
  label: "chart__network-label",
} as const;

const round = (n: number) => Math.round(n * 100) / 100;

/** How far one axis may stretch past the other to fill the plot. */
const STRETCH = 1.5;

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Whether the segment from `a` to `b` passes through `box` (Liang-Barsky). */
function crosses(a: { x: number; y: number }, b: { x: number; y: number }, box: Box): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  for (const [p, q] of [
    [-dx, a.x - box.x0],
    [dx, box.x1 - a.x],
    [-dy, a.y - box.y0],
    [dy, box.y1 - a.y],
  ] as const) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

/** How little of the plot's width the layout may keep, to make room for names. */
const LEAST_WIDTH = 0.6;

/** Where each node goes in a `width` × `height` plot, and which names fit. */
export function placeNetwork(
  nodes: readonly NetworkNode[],
  extent: Box,
  width: number,
  height: number,
  {
    labelSize,
    gap,
    radius,
    measure,
    links = [],
    every = nodes,
  }: {
    labelSize: number;
    gap: number;
    radius: number;
    measure: (text: string) => number;
    /** The links drawn, by their ends. A name is placed clear of them where it can be. */
    links?: readonly (readonly [NetworkNode, NetworkNode])[];
    /** Every node, hidden ones too, whose name the layout makes room for: so hiding one moves nothing. */
    every?: readonly NetworkNode[];
  },
): NetworkPlaced[] {
  // A dot and its ring stay inside the plot, and so does a name beside it:
  // a node on the top or bottom edge sits half a line in, or its name would
  // poke out and be left out. One scale keeps the layout's shape, so a link's
  // length still says something; each axis may stretch up to STRETCH times
  // it, to use a plot of another shape. Centred.
  //
  // A name goes on its node's outer side, away from the middle, where its
  // links don't run: right of a node in the right half, left of one in the
  // left. The layout is narrowed (to LEAST_WIDTH of the plot at most) until
  // the outer names fit inside the plot, so a node on the right edge isn't
  // named on its left, across its own links.
  const pad = radius + 2;
  const line = labelSize * 1.25;
  const padY = Math.max(pad, Math.ceil(line / 2));
  const spanX = extent.x1 - extent.x0;
  const spanY = extent.y1 - extent.y0;
  const across01 = (node: NetworkNode) => (spanX > 0 ? (node.x - extent.x0) / spanX : 0.5);
  const sideOf = (v: number): "left" | "right" => (v >= 0.5 ? "right" : "left");
  const widths = nodes.map((node) => measure(node.id));
  const u = nodes.map(across01);
  const outer = u.map(sideOf);
  const reserve = every.map((node) => {
    const v = across01(node);
    return { u: v, side: sideOf(v), need: radius + gap + measure(node.id) };
  });
  /** Where the layout's left edge may go, `across` px wide, for every outer name to fit. */
  const room = (across: number) => {
    let lo = pad;
    let hi = width - pad - across;
    for (const r of reserve) {
      if (r.side === "left") lo = Math.max(lo, r.need - r.u * across);
      else hi = Math.min(hi, width - r.need - r.u * across);
    }
    return [lo, hi] as const;
  };
  const widest = Math.max(0, width - pad * 2);
  let across = widest;
  if (spanX > 0) {
    const fits = (a: number) => {
      const [lo, hi] = room(a);
      return lo <= hi;
    };
    // Names too long to fit at LEAST_WIDTH leave the layout its full width:
    // the outer ones that don't fit go inside, or are left out.
    let lo = widest * LEAST_WIDTH;
    if (!fits(widest) && fits(lo)) {
      let hi = widest;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      across = lo;
    }
  }
  const fitX = spanX > 0 ? across / spanX : Infinity;
  const fitY = spanY > 0 ? Math.max(0, height - padY * 2) / spanY : Infinity;
  const scale = Math.min(fitX, fitY);
  const kx = Math.min(fitX, scale * STRETCH);
  const ky = Math.min(fitY, scale * STRETCH);
  // Centred, or as near the centre as the outer names allow.
  const drawn = spanX > 0 ? spanX * kx : 0;
  const [lo, hi] = room(drawn);
  const centred = (width - drawn) / 2;
  const left = lo <= hi ? Math.min(Math.max(centred, lo), hi) : centred;
  const placed: NetworkPlaced[] = nodes.map((node, i) => ({
    node,
    x: round(spanX > 0 ? left + u[i]! * drawn : width / 2),
    y: round(spanY > 0 ? height / 2 + (node.y - extent.y0 - spanY / 2) * ky : height / 2),
    text: "",
    side: outer[i]!,
  }));
  const index = new Map(nodes.map((node, i) => [node, i]));
  const segments = links.flatMap(([a, b]) => {
    const from = placed[index.get(a) ?? -1];
    const to = placed[index.get(b) ?? -1];
    return from && to ? [[from, to] as const] : [];
  });

  // Names, best-linked first: on the outer side, else the inner, else none.
  // Clear of every link where a side is; else where it overlaps no name or dot.
  const taken: Box[] = placed.map((p) => ({
    x0: p.x - pad,
    y0: p.y - pad,
    x1: p.x + pad,
    y1: p.y + pad,
  }));
  const order = [...placed.keys()].sort(
    (a, b) =>
      placed[b]!.node.degree - placed[a]!.node.degree ||
      placed[a]!.node.step - placed[b]!.node.step,
  );
  for (const i of order) {
    const p = placed[i]!;
    const w = widths[i]!;
    const y0 = p.y - line / 2;
    const y1 = p.y + line / 2;
    if (y0 < 0 || y1 > height) continue;
    const sides = [outer[i]!, outer[i] === "right" ? "left" : "right"] as const;
    const boxes = sides
      .map((side) => {
        const x0 = side === "right" ? p.x + radius + gap : p.x - radius - gap - w;
        return { side, box: { x0, y0, x1: x0 + w, y1 } };
      })
      .filter(({ box }) => box.x0 >= 0 && box.x1 <= width && !taken.some((t) => overlaps(t, box)));
    const choice =
      boxes.find(({ box }) => !segments.some(([a, b]) => crosses(a, b, box))) ?? boxes[0];
    if (!choice) continue;
    taken.push(choice.box);
    p.text = p.node.id;
    p.side = choice.side;
  }
  return placed;
}

export class Network extends ComponentCore<NetworkNode[], NetworkConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = NetworkDefaultConfig;

  /** The nodes as last drawn, in the data's order. */
  placed: NetworkPlaced[] = [];
  private readonly linkGroup;
  private readonly nodeGroup;

  constructor(config?: NetworkConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    this.g.classed(S.root, true);
    // Links under the nodes they join.
    this.linkGroup = this.g.append("g").attr("class", S.links);
    this.nodeGroup = this.g.append("g").attr("class", S.nodes);
  }

  override _render(duration = this.config.duration): void {
    super._render(duration);
    const nodes: NetworkNode[] = this.datamodel.data ?? [];
    const {
      edges = [],
      extent = { x0: 0, y0: 0, x1: 0, y1: 0 },
      labelFont = "10px sans-serif",
      labelSize = 10,
      gap = 4,
      radius = 5,
      every = nodes,
    } = this.config;
    const drawn = new Set(nodes);
    this.placed = placeNetwork(nodes, extent, this._width, this._height, {
      labelSize,
      gap,
      radius,
      measure: (text) => measureTextWidth(text, labelFont),
      links: edges
        .filter((e) => drawn.has(e.source) && drawn.has(e.target))
        .map((e) => [e.source, e.target] as const),
      every,
    });
    const at = new Map(this.placed.map((p) => [p.node, p]));

    const lines = this.linkGroup
      .selectAll<SVGLineElement, NetworkEdge>(`.${S.link}`)
      .data(
        edges.filter((e) => at.has(e.source) && at.has(e.target)),
        (e) => e.key,
      )
      .join("line")
      .attr("class", S.link)
      .style("stroke-width", (e) => `${e.width}px`);
    smartTransition(lines, duration)
      .attr("x1", (e) => at.get(e.source)!.x)
      .attr("y1", (e) => at.get(e.source)!.y)
      .attr("x2", (e) => at.get(e.target)!.x)
      .attr("y2", (e) => at.get(e.target)!.y);

    const groups = this.nodeGroup
      .selectAll<SVGGElement, NetworkPlaced>(`.${S.node}`)
      .data(this.placed, (p) => p.node.id)
      .join((enter) => {
        const g = enter.append("g").attr("class", S.node);
        g.append("circle").attr("class", S.dot);
        g.append("text").attr("class", S.label);
        return g;
      });
    smartTransition(groups, duration).attr("transform", (p) => `translate(${p.x},${p.y})`);
    groups
      .select<SVGCircleElement>(`.${S.dot}`)
      .attr("r", radius)
      .style("fill", (p) => p.node.colorVar);
    groups
      .select<SVGTextElement>(`.${S.label}`)
      .text((p) => p.text)
      .attr("x", (p) => (p.side === "right" ? radius + gap : -(radius + gap)))
      .attr("dy", "0.32em")
      .attr("text-anchor", (p) => (p.side === "right" ? "start" : "end"));
  }

  /** The node nearest a client point, within `reach` px of its centre. */
  hit(clientX: number, clientY: number, reach: number): NetworkPlaced | undefined {
    const ctm = (this.g.node() as SVGGElement | null)?.getScreenCTM();
    if (!ctm) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    let near: NetworkPlaced | undefined;
    let nearest = reach;
    for (const p of this.placed) {
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < nearest) {
        near = p;
        nearest = distance;
      }
    }
    return near;
  }
}
