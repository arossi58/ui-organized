/**
 * What the hierarchy charts (treemap and sunburst) share: their spec, which
 * nodes are shown and in what colour, each node's shares, the readout and the
 * keyboard's highlight. The table is `tables/hierarchy.ts`.
 *
 * - **Branches.** The top-level branches are the colour entities: each takes
 *   a palette slot by its place, and every node under it takes the same, so a
 *   colour follows its branch however deep. A lone root with children is the
 *   whole the chart shows, not a branch: its children are the branches, and it
 *   is listed first in the table but drawn as nothing but the plot itself.
 * - **Hiding** a branch, from the legend, leaves it and everything under it out
 *   of the plot and the table, and the shares of the whole are of what is left,
 *   as a donut's are.
 * - **Steps** are the table's rows the plot draws: every node but the whole.
 */
import { formatValue } from "../format.js";
import { hierarchyOf, type ChartHierarchy, type HierarchyNode } from "../hierarchy.js";
import type { ReadoutRow } from "../readout.js";
import { CHART_CLASS } from "../frame.js";
import { resolveSeries, type ResolvedSeries } from "../series.js";
import { cached } from "../stats/memo.js";
import { shareText, type HierarchyTableRow } from "../tables/hierarchy.js";
import type { HierarchyMark } from "../custom/hierarchy-nodes.js";
import type { ChartSpecBase } from "./shared.js";

/** What the readout and the table call a node's two shares. */
export interface HierarchyShareLabels {
  /** Its share of its parent's value. */
  parent: string;
  /** Its share of the whole shown. */
  total: string;
}

export const HIERARCHY_SHARE_LABELS: HierarchyShareLabels = {
  parent: "Share of parent",
  total: "Share of total",
};

/** What a treemap's and a sunburst's specs share. */
export interface HierarchyChartSpecBase extends ChartSpecBase {
  /** The field naming each node: unique across the hierarchy. */
  index: string;
  /** The field holding each node's parent's name. Default `"parent"`. */
  parent?: string;
  /** The field holding each leaf's size. A parent without one is its children's sum. */
  value: string;
  /** Top-level branches left out, by name. */
  hidden?: readonly string[];
  /** What the readout calls the value. Default: `value`. */
  valueLabel?: string;
  /** What it calls a node's share of its parent. Default "Share of parent". */
  parentShareLabel?: string;
  /** What it calls a node's share of the whole. Default "Share of total". */
  totalShareLabel?: string;
  /** Each node's name inside its mark, where it fits whole. Default true. */
  labels?: boolean;
}

/** The hierarchy of a spec's data, and its branches: worked out once per data and fields. */
export interface HierarchyLayout {
  hierarchy: ChartHierarchy;
  /** The lone root with children, which every branch is part of; null when there is none. */
  whole: HierarchyNode | null;
  /** The colour entities: the whole's children, or else every root. */
  branches: readonly HierarchyNode[];
}

export function hierarchyLayout(
  data: HierarchyChartSpecBase["data"],
  index: string,
  parent: string | undefined,
  value: string,
): HierarchyLayout {
  return cached(data, `hierarchy:${index}:${parent ?? ""}:${value}`, () => {
    const hierarchy = hierarchyOf(data, { index, parent, value });
    warnAboutProblems(hierarchy);
    const lone = hierarchy.roots.length === 1 ? hierarchy.roots[0]! : null;
    const whole = lone && lone.children.length > 0 ? lone : null;
    return { hierarchy, whole, branches: whole ? whole.children : hierarchy.roots };
  });
}

/**
 * Say once per data, in development, which rows were left out and why: a
 * chart quietly missing a row is harder to trace than one that says so.
 */
function warnAboutProblems(hierarchy: ChartHierarchy): void {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> } };
  if (!hierarchy.problems.length || g.process?.env?.NODE_ENV === "production") return;
  const why = {
    unnamed: () => "has no name",
    duplicate: () => "repeats a name",
    "unknown-parent": (parent?: string) => `names a parent no row has ("${parent}")`,
    cycle: () => "is its own ancestor",
  };
  const lines = hierarchy.problems.map(
    (p) => `row ${p.position}${p.name ? ` ("${p.name}")` : ""} ${why[p.kind](p.parent)}`,
  );
  console.warn(
    `@ui-organized/charts: ${lines.length} row(s) left out of the hierarchy: ${lines.join("; ")}.`,
  );
}

/** One node shown, with its colour and shares. */
export interface HierarchyItem extends HierarchyTableRow {
  node: HierarchyNode;
  /** Its branch's legend entry; null for the whole. */
  branch: ResolvedSeries | null;
  colorVar: string;
  /** Its names from its branch down, its own last: the readout's title. */
  path: readonly string[];
}

/** What a spec shows, with its hidden branches left out. */
export interface HierarchyView {
  layout: HierarchyLayout;
  /** Every branch as a legend entry, hidden or not. */
  branches: ResolvedSeries[];
  /** Every node shown, in the table's order: the whole first, when there is one. */
  items: HierarchyItem[];
  /** The ones the plot draws, which the keyboard steps through: all but the whole. */
  steps: HierarchyItem[];
  /** What the shown whole is worth. */
  total: number;
}

export function hierarchyView(
  spec: Pick<HierarchyChartSpecBase, "data" | "index" | "parent" | "value">,
  hidden: readonly string[] = [],
): HierarchyView {
  const layout = hierarchyLayout(spec.data, spec.index, spec.parent, spec.value);
  const { whole } = layout;
  const branches = resolveSeries(
    layout.branches.map((b) => ({ key: b.name, label: b.name })),
    hidden,
  );
  const branchOf = new Map(layout.branches.map((b, i) => [b, branches[i]!] as const));
  const hiddenValue = layout.branches
    .filter((b) => branchOf.get(b)!.hidden)
    .reduce((sum, b) => sum + b.value, 0);
  const total = Math.max(0, (whole ? whole.value : layout.hierarchy.total) - hiddenValue);
  const share = (part: number, of: number) => (of > 0 ? part / of : null);

  const items: HierarchyItem[] = [];
  const visit = (node: HierarchyNode, branch: ResolvedSeries | null, path: readonly string[]) => {
    const parentValue = node.parent === whole && whole ? total : (node.parent?.value ?? 0);
    items.push({
      node,
      name: node.name,
      parent: node.parent?.name ?? null,
      // The whole is worth what is shown of it.
      value: node === whole ? total : node.value,
      branch,
      colorVar: branch?.colorVar ?? "transparent",
      path,
      parentShare: node.parent ? share(node.value, parentValue) : null,
      totalShare: share(node === whole ? total : node.value, total),
    });
    for (const child of node.children) {
      const own = branch ?? branchOf.get(child)!;
      if (!own.hidden) visit(child, own, [...path, child.name]);
    }
  };
  if (whole) {
    visit(whole, null, []);
  } else {
    for (const root of layout.branches) {
      const own = branchOf.get(root)!;
      if (!own.hidden) visit(root, own, [root.name]);
    }
  }
  return { layout, branches, items, steps: items.filter((i) => i.node !== whole), total };
}

/** The marks of a view's steps, for `TreemapTiles` and `SunburstArcs`. */
export function hierarchyMarks(
  view: HierarchyView,
  options: { labels: boolean; detail?: (item: HierarchyItem) => string },
): HierarchyMark[] {
  const { whole } = view.layout;
  return view.steps.map((item) => ({
    key: item.name,
    parent: item.node.parent && item.node.parent !== whole ? item.node.parent.name : null,
    value: item.value,
    colorVar: item.colorVar,
    branch: item.branch!.key,
    label: options.labels ? item.name : undefined,
    detail: options.labels ? options.detail?.(item) : undefined,
  }));
}

/** A node's readout: its path, then its value in its branch's colour and its two shares. */
export function hierarchyReadout(
  item: HierarchyItem,
  spec: HierarchyChartSpecBase,
): { title: string; rows: ReadoutRow[] } {
  const labels = {
    parent: spec.parentShareLabel ?? HIERARCHY_SHARE_LABELS.parent,
    total: spec.totalShareLabel ?? HIERARCHY_SHARE_LABELS.total,
  };
  const rows: ReadoutRow[] = [
    {
      label: spec.valueLabel ?? spec.value,
      value: formatValue(item.value, spec.valueFormat, spec.locale),
      colorVar: item.colorVar,
      shape: "rect",
    },
  ];
  // The shares the table gives, without its dashes.
  if (item.parentShare !== null)
    rows.push({
      label: labels.parent,
      value: shareText(item.parentShare, spec.locale),
      colorVar: "transparent",
      shape: "rect",
    });
  if (item.totalShare !== null)
    rows.push({
      label: labels.total,
      value: shareText(item.totalShare, spec.locale),
      colorVar: "transparent",
      shape: "rect",
    });
  return { title: item.path.join(" / "), rows };
}

/**
 * Mark a node and everything under it as the one a step picked out, so the
 * stylesheet sets the rest back; an empty list clears the mark.
 */
export function markSubtree(plot: HTMLElement, marks: readonly Element[]): void {
  const keep = new Set(marks);
  for (const el of plot.querySelectorAll(`.${CHART_CLASS.activeMark}`)) {
    if (!keep.has(el)) el.classList.remove(CHART_CLASS.activeMark);
  }
  for (const el of marks) el.classList.add(CHART_CLASS.activeMark);
}
