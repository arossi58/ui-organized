/**
 * A treemap, drawn as a Unovis component of our own.
 *
 * Unovis has a Treemap, but it lays out rows by equal-depth layer accessors,
 * so a hierarchy whose leaves sit at different depths, or a parent worth more
 * than its children, needs padding rows; it draws every parent as a tile under
 * its children; and it picks each label's colour from a lightness test run
 * against `document.body`, not the chart's theme. This draws the same d3
 * layout (`treemap`, squarified) from the hierarchy as it is.
 *
 * Only leaves are filled: each a tile in its top-level branch's colour, with a
 * 2px gap of surface between every tile, so a branch reads as one colour made
 * of parts. A parent is an empty outline the readout is placed by; with
 * `nested`, it also gets a strip across its top holding its name, which the
 * pointer reads, so nesting below the top level reads too.
 *
 * Each node is one group in a flat list, with `unovis-series-key` naming its
 * branch, so the legend's isolate and a step's highlight are classes on it.
 */
import { ComponentCore } from "@unovis/ts/core/component";
import type { ComponentConfigInterface } from "@unovis/ts/core/component/config";
import { smartTransition } from "@unovis/ts/utils/d3";
import { measureTextWidth } from "@unovis/ts/utils/text-measure";
import { treemap, treemapSquarify, type HierarchyRectangularNode } from "d3-hierarchy";

import { SERIES_KEY_ATTR } from "../renderers/mark-state.js";
import { markHierarchy, type HierarchyMark, type MarkBox } from "./hierarchy-nodes.js";

export interface TreemapTilesConfigInterface extends ComponentConfigInterface {
  /** What the whole plot is worth: the visible total, any part of it no node holds left empty. */
  total?: number;
  /** A strip across each parent's top with its name, its children below. */
  nested?: boolean;
  /** The surface between neighbouring tiles, in px. */
  gap?: number;
  /** The room between a tile's edge and its label, in px. */
  padding?: number;
  /** A tile's corners, in px. */
  radius?: number;
  /** The name's type, for measuring: `600 10px Inter`. */
  labelFont?: string;
  /** The value's type under it. */
  detailFont?: string;
  /** Their size in px: a line's height. */
  labelSize?: number;
  /** A parent's strip, with `nested`, in px. */
  headerSize?: number;
}

export const TreemapTilesDefaultConfig: TreemapTilesConfigInterface = {
  duration: 600,
  events: {},
  attributes: {},
  total: 0,
  nested: false,
  gap: 2,
  padding: 4,
  radius: 2,
  labelFont: "600 10px sans-serif",
  detailFont: "400 10px sans-serif",
  labelSize: 10,
  headerSize: 18,
};

/**
 * The stylesheet's hooks (`styles/custom.css`). Every class is ours, unhashed.
 * Exported apart from the class: a renderer that read them off the class at
 * its top level would keep the class in every bundle, used or not.
 */
export const TREEMAP_SELECTORS = {
  node: "chart__treemap-node",
  /** A leaf's fill. */
  tile: "chart__treemap-tile",
  /** A parent's outline, unpainted: what its readout is placed by. */
  area: "chart__treemap-area",
  /** A parent's strip with `nested`: its name, and what the pointer reads it by. */
  header: "chart__treemap-header",
  headerLabel: "chart__treemap-header-label",
  label: "chart__treemap-label",
  detail: "chart__treemap-detail",
} as const;
const S = TREEMAP_SELECTORS;

type TileNode = HierarchyRectangularNode<MarkBox>;

/** Where a node's text goes, worked out from its box; absent where it doesn't fit. */
interface Placed {
  label?: { x: number; y: number };
  detail?: { x: number; y: number };
  header?: { x: number; y: number };
}

const round = (v: number) => Math.round(v * 100) / 100;
const markOf = (d: TileNode) => d.data.mark!;

export class TreemapTiles extends ComponentCore<HierarchyMark[], TreemapTilesConfigInterface> {
  static selectors = S;
  protected override _defaultConfig = TreemapTilesDefaultConfig;

  /** Every node's group, in one flat list. */
  private readonly nodeGroup;

  constructor(config?: TreemapTilesConfigInterface) {
    super();
    this.config = this._defaultConfig;
    if (config) this.setConfig(config);
    this.nodeGroup = this.g.append("g");
  }

  /** Every node but the root, laid out in the component's box. */
  private layout(): TileNode[] {
    const { total = 0, nested, gap = 2, headerSize = 18 } = this.config;
    const marks: HierarchyMark[] = this.datamodel.data ?? [];
    const root = markHierarchy(marks, total);
    const layout = treemap<MarkBox>()
      .tile(treemapSquarify)
      .size([Math.max(0, this._width), Math.max(0, this._height)])
      .round(true)
      .paddingInner(gap);
    // A parent's strip: room above its children for its name.
    if (nested) layout.paddingTop((n) => (n.depth > 0 && n.children ? headerSize : 0));
    return layout(root)
      .descendants()
      .filter((n) => n.depth > 0);
  }

  /** Where each piece of a node's text fits, if anywhere. */
  private place(d: TileNode): Placed {
    const {
      nested,
      padding = 4,
      labelFont = "",
      detailFont = "",
      labelSize = 10,
      headerSize = 18,
    } = this.config;
    const mark = markOf(d);
    const width = d.x1 - d.x0;
    const height = d.y1 - d.y0;
    const out: Placed = {};
    if (d.children) {
      // A parent's name, in its strip, from its left edge.
      if (nested && mark.label && measureTextWidth(mark.label, labelFont) <= width) {
        out.header = { x: round(d.x0), y: round(d.y0 + Math.min(headerSize, height) / 2) };
      }
      return out;
    }
    // A leaf's name in its top corner, and its value under it, each only
    // where it fits whole inside the tile with room round it.
    const room = width - padding * 2;
    if (!mark.label || height < labelSize + padding * 2) return out;
    if (measureTextWidth(mark.label, labelFont) > room) return out;
    out.label = { x: round(d.x0 + padding), y: round(d.y0 + padding + labelSize / 2) };
    const line = labelSize * 1.3;
    if (
      mark.detail &&
      height >= labelSize + line + padding * 2 &&
      measureTextWidth(mark.detail, detailFont) <= room
    ) {
      out.detail = { x: out.label.x, y: round(out.label.y + line) };
    }
    return out;
  }

  override _render(customDuration?: number): void {
    super._render(customDuration);
    const { radius = 2, headerSize = 18, nested } = this.config;
    const duration = customDuration ?? this.config.duration ?? 0;
    const nodes = this.layout();
    const placed = new Map(nodes.map((d) => [markOf(d).key, this.place(d)] as const));
    const width = (d: TileNode) => Math.max(0, d.x1 - d.x0);
    const height = (d: TileNode) => Math.max(0, d.y1 - d.y0);

    const groups = this.nodeGroup
      .selectAll<SVGGElement, TileNode>(`.${S.node}`)
      .data(nodes, (d) => markOf(d).key)
      .join(
        (enter) => {
          const g = enter.append("g").attr("class", S.node);
          // A new tile fades in where it lands.
          g.append("rect")
            .attr("x", (d) => d.x0)
            .attr("y", (d) => d.y0)
            .attr("width", width)
            .attr("height", height)
            .style("opacity", 0);
          return g;
        },
        (update) => update,
        (exit) => exit.remove(),
      )
      .attr(SERIES_KEY_ATTR, (d) => `key:${markOf(d).branch}`)
      // Parents before their children, so a tile is never under its parent's strip.
      .order();

    const rects = groups
      .select<SVGRectElement>("rect")
      .attr("class", (d) => (d.children ? S.area : S.tile))
      .attr("fill", (d) => (d.children ? null : markOf(d).colorVar))
      .attr("rx", (d) =>
        d.children ? null : round(Math.min(radius, width(d) / 2, height(d) / 2)),
      );
    smartTransition(rects, duration)
      .attr("x", (d) => d.x0)
      .attr("y", (d) => d.y0)
      .attr("width", width)
      .attr("height", height)
      .style("opacity", 1);

    // A parent's strip, which the pointer reads it by.
    const headers = groups
      .selectAll<SVGRectElement, TileNode>(`.${S.header}`)
      .data(
        (d) => (nested && d.children ? [d] : []),
        (d) => markOf(d).key,
      )
      .join((enter) =>
        enter
          .append("rect")
          .attr("class", S.header)
          .attr("x", (d) => d.x0)
          .attr("y", (d) => d.y0)
          .attr("width", width),
      );
    smartTransition(headers, duration)
      .attr("x", (d) => d.x0)
      .attr("y", (d) => d.y0)
      .attr("width", width)
      .attr("height", (d) => Math.min(headerSize, height(d)));

    // Each line of text where `place` fitted it, and none where it didn't.
    const text = (
      className: string,
      slot: keyof Placed,
      content: (mark: HierarchyMark) => string | undefined,
    ) => {
      const at = (d: TileNode) => placed.get(markOf(d).key)?.[slot];
      const texts = groups
        .selectAll<SVGTextElement, TileNode>(`.${className}`)
        .data(
          (d) => (at(d) ? [d] : []),
          (d) => markOf(d).key,
        )
        .join((enter) =>
          enter
            .append("text")
            .attr("class", className)
            .attr("x", (d) => at(d)!.x)
            .attr("y", (d) => at(d)!.y)
            .style("opacity", 0),
        )
        .attr("dominant-baseline", "central")
        .text((d) => content(markOf(d)) ?? "");
      smartTransition(texts, duration)
        .attr("x", (d) => at(d)!.x)
        .attr("y", (d) => at(d)!.y)
        .style("opacity", 1);
    };
    text(S.headerLabel, "header", (m) => m.label);
    text(S.label, "label", (m) => m.label);
    text(S.detail, "detail", (m) => m.detail);
  }

  /** A node's group, by its key. */
  nodeElement(key: string): SVGGElement | undefined {
    return (
      this.nodeGroup
        .selectAll<SVGGElement, TileNode>(`.${S.node}`)
        .filter((d) => markOf(d).key === key)
        .node() ?? undefined
    );
  }

  /** The groups of a node and everything under it. */
  subtreeElements(key: string): SVGGElement[] {
    return this.nodeGroup
      .selectAll<SVGGElement, TileNode>(`.${S.node}`)
      .filter((d) => d.ancestors().some((a) => a.data.mark?.key === key))
      .nodes();
  }
}
