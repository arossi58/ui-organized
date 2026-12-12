/**
 * A tree, drawn as a Unovis component of our own.
 *
 * d3-hierarchy's tidy layout places the nodes; this fits them to the size
 * the SingleContainer gives, with room for every name it can show. Like
 * `Geo`, it subclasses `ComponentCore`, so the container sizes it and
 * destroying the container destroys it. The renderer reads what the pointer
 * is on through `hit` (`renderers/tree.ts`).
 *
 * Two orientations:
 *
 * - `horizontal` (the default): roots on the left, each level a column to
 *   the right. A node is a dot; a parent's name sits to its left, a leaf's
 *   to its right, so names never sit on the links between columns' nodes.
 *   The columns are spaced by the names they hold, and the rows share the
 *   plot's height.
 * - `vertical`: an org chart. Roots on top, each level a row below; a node
 *   is a box with its name inside, and links are elbows.
 *
 * Every name is measured. One too long for the room is cut at its end with
 * an ellipsis, all of them to one width, the widest that fits; below a few
 * characters' width the names are left out. A horizontal tree's name that
 * would overlap the one above it in its column is left out too. The readout
 * and the table always give every name.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import { hierarchy, tree as tidyTree, type HierarchyNode as D3Node } from "d3-hierarchy";

export type TreeOrientation = "horizontal" | "vertical";

/** One node, as the renderer hands it over. */
export interface TreeItem {
  /** Its name: unique, and what its label says. */
  name: string;
  /** Its place depth first: the keyboard's step. */
  step: number;
  /** 0 for a root. */
  depth: number;
  parent: TreeItem | null;
  children: TreeItem[];
}

export interface TreeConfigInterface extends ComponentConfigInterface {
  orientation?: TreeOrientation;
  /** The labels' font, as canvas takes it, for measuring them. */
  labelFont?: string;
  /** The labels' size in px. */
  labelSize?: number;
  /** Space between a dot and its name, and inside a box round its name, in px. */
  gap?: number;
  /** Space between neighbouring boxes of an org chart, in px. */
  spacing?: number;
  /** A dot's radius, in px. */
  radius?: number;
  /** A box's corner radius, in px. */
  boxRadius?: number;
}

export const TreeDefaultConfig: TreeConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  orientation: "horizontal",
  labelFont: "10px sans-serif",
  labelSize: 10,
  gap: 8,
  spacing: 16,
  radius: 4,
  boxRadius: 4,
};

/** A node as drawn, in the plot's px. */
export interface TreePlaced {
  item: TreeItem;
  /** Its centre: a dot's, or a box's. */
  x: number;
  y: number;
  /** Its name as drawn: whole, cut short, or `""` when left out. */
  text: string;
  /** A horizontal tree's name: to the dot's left or right. */
  side: "left" | "right";
  /** An org chart's box size. */
  width: number;
  height: number;
  /** The box the pointer reads it in: the dot or box, with its name. */
  hit: { x0: number; y0: number; x1: number; y1: number };
}

export interface TreeLink {
  /** The child's name: a link is its child's. */
  key: string;
  child: TreeItem;
  d: string;
}

export interface TreeLayout {
  /** In the items' order. */
  placed: TreePlaced[];
  links: TreeLink[];
}

/** The stylesheet's hooks (`styles/custom.css`). */
const S = {
  root: "chart__tree",
  links: "chart__tree-links",
  link: "chart__tree-link",
  nodes: "chart__tree-nodes",
  node: "chart__tree-node",
  dot: "chart__tree-dot",
  box: "chart__tree-box",
  label: "chart__tree-label",
} as const;

const ELLIPSIS = "…";
/** The fewest characters' room a cut name keeps before names are left out. */
const MIN_CHARS = 4;

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * `text` cut at its end to fit `room` px, with an ellipsis; `""` when not
 * even one character does.
 */
export function fitText(text: string, room: number, measure: (t: string) => number): string {
  if (measure(text) <= room) return text;
  let lo = 0;
  let hi = text.length - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid).trimEnd() + ELLIPSIS) <= room) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? "" : text.slice(0, lo).trimEnd() + ELLIPSIS;
}

/**
 * The widest cap, between `least` and `most`, under which `need(cap)` fits
 * `room`: `Infinity` when every name fits whole, 0 when not even `least`
 * does.
 */
function widestCap(need: (cap: number) => number, room: number, least: number, most: number) {
  if (need(Infinity) <= room) return Infinity;
  if (need(least) > room) return 0;
  let lo = least;
  let hi = most;
  for (let i = 0; i < 24 && hi - lo > 0.5; i++) {
    const mid = (lo + hi) / 2;
    if (need(mid) <= room) lo = mid;
    else hi = mid;
  }
  return lo;
}

interface LayoutOptions {
  orientation: TreeOrientation;
  labelSize: number;
  gap: number;
  spacing: number;
  radius: number;
  measure: (text: string) => number;
}

/** A forest under one root of its own, which is never drawn, so d3 lays it out as one tree. */
type Laid = D3Node<TreeItem | { children: TreeItem[] }> & { x: number; y: number };

function laidOut(roots: TreeItem[], separation: (a: Laid, b: Laid) => number) {
  const top = hierarchy<TreeItem | { children: TreeItem[] }>(
    { children: roots },
    (d) => d.children,
  );
  tidyTree<TreeItem | { children: TreeItem[] }>()
    .nodeSize([1, 1])
    .separation(separation as never)(top);
  const at = new Map<TreeItem, Laid>();
  top.eachBefore((n) => {
    if (n.depth > 0) at.set(n.data as TreeItem, n as Laid);
  });
  return at;
}

/** Where every node goes in a `width` × `height` plot. */
export function layoutTree(
  items: readonly TreeItem[],
  width: number,
  height: number,
  options: LayoutOptions,
): TreeLayout {
  if (items.length === 0) return { placed: [], links: [] };
  const roots = items.filter((item) => item.parent === null);
  // A plot with no size yet (a hidden tab) still gets every node, squeezed
  // into a point, so each has an element to step to until it is sized.
  const w = Math.max(0, width || 0);
  const h = Math.max(0, height || 0);
  return options.orientation === "vertical"
    ? layoutVertical(items, roots, w, h, options)
    : layoutHorizontal(items, roots, w, h, options);
}

function layoutHorizontal(
  items: readonly TreeItem[],
  roots: TreeItem[],
  width: number,
  height: number,
  { labelSize, gap, radius, measure }: LayoutOptions,
): TreeLayout {
  const line = labelSize * 1.25;
  const pad = radius + gap;
  const at = laidOut(roots, (a, b) => (a.parent === b.parent ? 1 : 1.5));
  const depth = Math.max(...items.map((i) => i.depth));
  const full = new Map(items.map((i) => [i, measure(i.name)]));
  const left = (i: TreeItem) => i.children.length > 0;

  // The rows share the height, half a line kept clear at the top and bottom.
  const breadth = [...at.values()].map((n) => n.x);
  const low = Math.min(...breadth);
  const span = Math.max(...breadth) - low;
  const yOf = (b: number) =>
    span === 0 ? height / 2 : line / 2 + ((b - low) / span) * Math.max(0, height - line);

  // A leaf's name to the right of column d and a parent's to the left of
  // column d + 1 share the room between, so they need it side by side where
  // they share a row, and only the wider one's elsewhere.
  const sideBySide = items.flatMap((a) =>
    left(a)
      ? []
      : items
          .filter(
            (b) =>
              b.depth === a.depth + 1 &&
              left(b) &&
              Math.abs(yOf(at.get(a)!.x) - yOf(at.get(b)!.x)) < line,
          )
          .map((b) => [a, b] as const),
  );

  // The room each column's names need, either side of its nodes, under a cap.
  const widest = (cap: number, d: number, onLeft: boolean) =>
    Math.max(
      0,
      ...items
        .filter((i) => i.depth === d && left(i) === onLeft)
        .map((i) => (cap === 0 ? 0 : Math.min(full.get(i)!, cap))),
    );
  const columns = (cap: number) => {
    const lead = widest(cap, 0, true);
    const tail = widest(cap, depth, false);
    const gaps: number[] = [];
    const named = (i: TreeItem) => (cap === 0 ? 0 : Math.min(full.get(i)!, cap));
    for (let d = 0; d < depth; d++) {
      const shared = sideBySide
        .filter(([a]) => a.depth === d)
        .map(([a, b]) => named(a) + named(b) + gap);
      gaps.push(
        Math.max(widest(cap, d, false), widest(cap, d + 1, true), ...shared) + pad * 2 + gap * 2,
      );
    }
    const start = lead > 0 ? lead + pad : radius;
    const end = tail > 0 ? tail + pad : radius;
    return { start, gaps, end, total: start + gaps.reduce((a, b) => a + b, 0) + end };
  };
  const most = Math.max(0, ...full.values());
  const cap = widestCap((c) => columns(c).total, width, labelSize * MIN_CHARS * 0.6, most);
  const fit = columns(cap);
  // Room to spare widens the links; too little (no names, a narrow plot)
  // narrows every column alike.
  const spare = width - fit.total;
  const stretch = spare >= 0 ? 1 : width / fit.total;
  const xs = [fit.start * stretch + (depth === 0 && spare > 0 ? spare / 2 : 0)];
  for (let d = 0; d < depth; d++) {
    xs.push(xs[d]! + fit.gaps[d]! * stretch + (spare > 0 ? spare / depth : 0));
  }

  const placed: TreePlaced[] = items.map((item) => {
    const x = xs[item.depth]!;
    const y = yOf(at.get(item)!.x);
    const side = left(item) ? "left" : "right";
    const text = cap === Infinity ? item.name : cap === 0 ? "" : fitText(item.name, cap, measure);
    return { item, x, y, text, side, width: 0, height: 0, hit: { x0: 0, y0: 0, x1: 0, y1: 0 } };
  });
  // A name that would overlap the one above it, on its side of its column, is
  // left out.
  const lanes = new Map<string, TreePlaced[]>();
  for (const p of placed) {
    const lane = `${p.item.depth}:${p.side}`;
    lanes.set(lane, [...(lanes.get(lane) ?? []), p]);
  }
  for (const lane of lanes.values()) {
    let last = -Infinity;
    for (const p of [...lane].sort((a, b) => a.y - b.y)) {
      if (!p.text) continue;
      if (p.y - last < line) p.text = "";
      else last = p.y;
    }
  }
  for (const p of placed) {
    const reach = p.text ? pad + measure(p.text) : radius + 2;
    p.hit = {
      x0: round(p.side === "left" ? p.x - reach : p.x - radius - 2),
      x1: round(p.side === "left" ? p.x + radius + 2 : p.x + reach),
      y0: round(p.y - Math.max(radius + 2, line / 2)),
      y1: round(p.y + Math.max(radius + 2, line / 2)),
    };
    p.x = round(p.x);
    p.y = round(p.y);
  }

  const byItem = new Map(placed.map((p) => [p.item, p]));
  const links: TreeLink[] = [];
  for (const p of placed) {
    const parent = p.item.parent && byItem.get(p.item.parent);
    if (!parent) continue;
    const mid = round((parent.x + p.x) / 2);
    links.push({
      key: p.item.name,
      child: p.item,
      d: `M${parent.x},${parent.y}C${mid},${parent.y} ${mid},${p.y} ${p.x},${p.y}`,
    });
  }
  return { placed, links };
}

function layoutVertical(
  items: readonly TreeItem[],
  roots: TreeItem[],
  width: number,
  height: number,
  { labelSize, gap, spacing, measure }: LayoutOptions,
): TreeLayout {
  const line = labelSize * 1.25;
  const padY = Math.round(gap * 0.75);
  const boxHeight = Math.round(line + padY * 2);
  const least = gap * 2 + labelSize;
  const full = new Map(items.map((i) => [i, measure(i.name)]));
  const depth = Math.max(...items.map((i) => i.depth));

  const boxWidth = (item: TreeItem, cap: number) =>
    cap === 0 ? least : Math.max(least, Math.min(full.get(item)!, cap) + gap * 2);
  const arrange = (cap: number) => {
    const at = laidOut(roots, (a, b) => {
      const room =
        boxWidth(a.data as TreeItem, cap) / 2 +
        boxWidth(b.data as TreeItem, cap) / 2 +
        (a.parent === b.parent ? spacing : spacing * 2);
      return room;
    });
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const [item, n] of at) {
      x0 = Math.min(x0, n.x - boxWidth(item, cap) / 2);
      x1 = Math.max(x1, n.x + boxWidth(item, cap) / 2);
    }
    return { at, x0, total: x1 - x0 };
  };
  const most = Math.max(0, ...full.values());
  const cap = widestCap((c) => arrange(c).total, width, labelSize * MIN_CHARS * 0.6, most);
  const { at, x0, total } = arrange(cap);
  // Centred when it fits; squeezed to the width, boxes and all, when even
  // nameless boxes don't.
  const scale = total > width ? width / total : 1;
  const offset = total > width ? 0 : (width - total) / 2;

  // Levels share the height, but no further apart than a few boxes' height.
  const levelGap =
    depth === 0 ? 0 : Math.max(0, Math.min((height - boxHeight) / depth, boxHeight * 3));
  const top = (height - (depth * levelGap + boxHeight)) / 2;

  const placed: TreePlaced[] = items.map((item) => {
    const w = boxWidth(item, cap) * scale;
    const x = offset + (at.get(item)!.x - x0) * scale;
    const y = top + item.depth * levelGap + boxHeight / 2;
    const text = cap === Infinity ? item.name : cap === 0 ? "" : fitText(item.name, cap, measure);
    return {
      item,
      x: round(x),
      y: round(y),
      text,
      side: "right",
      width: round(w),
      height: boxHeight,
      hit: {
        x0: round(x - w / 2),
        x1: round(x + w / 2),
        y0: round(y - boxHeight / 2),
        y1: round(y + boxHeight / 2),
      },
    };
  });
  const byItem = new Map(placed.map((p) => [p.item, p]));
  const links: TreeLink[] = [];
  for (const p of placed) {
    const parent = p.item.parent && byItem.get(p.item.parent);
    if (!parent) continue;
    const from = round(parent.y + boxHeight / 2);
    const to = round(p.y - boxHeight / 2);
    const elbow = round((from + to) / 2);
    links.push({
      key: p.item.name,
      child: p.item,
      d: `M${parent.x},${from}V${elbow}H${p.x}V${to}`,
    });
  }
  return { placed, links };
}

export class Tree extends ComponentCore<TreeItem[], TreeConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = TreeDefaultConfig;

  /** The nodes as last drawn, in the items' order. */
  placed: TreePlaced[] = [];
  private readonly linkGroup;
  private readonly nodeGroup;

  constructor(config?: TreeConfigInterface) {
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
    const items: TreeItem[] = this.datamodel.data ?? [];
    const {
      orientation = "horizontal",
      labelFont = "10px sans-serif",
      labelSize = 10,
      gap = 8,
      spacing = 16,
      radius = 4,
      boxRadius = 4,
    } = this.config;
    const vertical = orientation === "vertical";
    const layout = layoutTree(items, this._width, this._height, {
      orientation,
      labelSize,
      gap,
      spacing,
      radius,
      measure: (text) => measureTextWidth(text, labelFont),
    });
    this.placed = layout.placed;

    const links = this.linkGroup
      .selectAll<SVGPathElement, TreeLink>(`.${S.link}`)
      .data(layout.links, (l) => l.key)
      .join("path")
      .attr("class", S.link);
    smartTransition(links, duration).attr("d", (l) => l.d);

    const nodes = this.nodeGroup
      .selectAll<SVGGElement, TreePlaced>(`.${S.node}`)
      .data(layout.placed, (p) => p.item.name)
      .join((enter) => {
        const g = enter.append("g").attr("class", S.node);
        g.append(vertical ? "rect" : "circle").attr("class", vertical ? S.box : S.dot);
        g.append("text").attr("class", S.label);
        return g;
      });
    smartTransition(nodes, duration).attr("transform", (p) => `translate(${p.x},${p.y})`);
    if (vertical) {
      nodes
        .select<SVGRectElement>(`.${S.box}`)
        .attr("x", (p) => round(-p.width / 2))
        .attr("y", (p) => round(-p.height / 2))
        .attr("width", (p) => p.width)
        .attr("height", (p) => p.height)
        .attr("rx", boxRadius);
    } else {
      nodes.select<SVGCircleElement>(`.${S.dot}`).attr("r", radius);
    }
    nodes
      .select<SVGTextElement>(`.${S.label}`)
      .text((p) => p.text)
      .attr("x", (p) => (vertical ? 0 : p.side === "left" ? -(radius + gap) : radius + gap))
      .attr("dy", "0.32em")
      .attr("text-anchor", (p) => (vertical ? "middle" : p.side === "left" ? "end" : "start"));
  }

  /** The node the pointer at a client point reads: the one it is on, else the nearest within `reach` px. */
  hit(clientX: number, clientY: number, reach: number): TreePlaced | undefined {
    const ctm = (this.g.node() as SVGGElement | null)?.getScreenCTM();
    if (!ctm) return undefined;
    const at = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    let near: TreePlaced | undefined;
    let nearest = reach;
    for (const p of this.placed) {
      const { x0, y0, x1, y1 } = p.hit;
      if (at.x >= x0 && at.x <= x1 && at.y >= y0 && at.y <= y1) return p;
      const distance = Math.hypot(p.x - at.x, p.y - at.y);
      if (distance < nearest) {
        near = p;
        nearest = distance;
      }
    }
    return near;
  }
}
