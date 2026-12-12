/**
 * A network, drawn as a Unovis component of our own.
 *
 * The renderer lays the nodes out once, with d3-force, in a space of its own
 * (`renderers/network.ts`); this fits that space to the size the
 * SingleContainer gives, stretched to fill it, and draws a line per link
 * under a dot per node. Like `Geo`, it subclasses `ComponentCore`, so the
 * container sizes it and destroying the container destroys it.
 *
 * Names go where they fit: the best-linked nodes first, each to the right of
 * its dot, else to the left, else left out, so no name overlaps another or a
 * dot. The readout and the table give every name.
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
  }: {
    labelSize: number;
    gap: number;
    radius: number;
    measure: (text: string) => number;
  },
): NetworkPlaced[] {
  // A dot and its ring stay inside the plot, and so does a name beside it:
  // a node on the top or bottom edge sits half a line in, or its name would
  // poke out and be left out. One scale keeps the layout's shape, so a link's
  // length still says something; each axis may stretch up to STRETCH times
  // it, to use a plot of another shape. Centred.
  const pad = radius + 2;
  const line = labelSize * 1.25;
  const padY = Math.max(pad, Math.ceil(line / 2));
  const spanX = extent.x1 - extent.x0;
  const spanY = extent.y1 - extent.y0;
  const fitX = spanX > 0 ? Math.max(0, width - pad * 2) / spanX : Infinity;
  const fitY = spanY > 0 ? Math.max(0, height - padY * 2) / spanY : Infinity;
  const scale = Math.min(fitX, fitY);
  const at = (v: number, lo: number, span: number, fit: number, size: number) =>
    span > 0 ? size / 2 + (v - lo - span / 2) * Math.min(fit, scale * STRETCH) : size / 2;
  const placed: NetworkPlaced[] = nodes.map((node) => ({
    node,
    x: round(at(node.x, extent.x0, spanX, fitX, width)),
    y: round(at(node.y, extent.y0, spanY, fitY, height)),
    text: "",
    side: "right",
  }));

  // Names, best-linked first: right of the dot, else left, else none.
  const taken: Box[] = placed.map((p) => ({
    x0: p.x - pad,
    y0: p.y - pad,
    x1: p.x + pad,
    y1: p.y + pad,
  }));
  const order = [...placed].sort(
    (a, b) => b.node.degree - a.node.degree || a.node.step - b.node.step,
  );
  for (const p of order) {
    const w = measure(p.node.id);
    const y0 = p.y - line / 2;
    const y1 = p.y + line / 2;
    if (y0 < 0 || y1 > height) continue;
    for (const side of ["right", "left"] as const) {
      const x0 = side === "right" ? p.x + radius + gap : p.x - radius - gap - w;
      const box = { x0, y0, x1: x0 + w, y1 };
      if (box.x0 < 0 || box.x1 > width) continue;
      if (taken.some((t) => overlaps(t, box))) continue;
      taken.push(box);
      p.text = p.node.id;
      p.side = side;
      break;
    }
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
    } = this.config;
    this.placed = placeNetwork(nodes, extent, this._width, this._height, {
      labelSize,
      gap,
      radius,
      measure: (text) => measureTextWidth(text, labelFont),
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
