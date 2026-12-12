/**
 * A hierarchy read from flat rows: the input every hierarchy chart takes.
 *
 * Each row is one node. `index` names the field holding the node's name, which
 * is unique across the whole hierarchy; `parent` names the field holding its
 * parent's name, and a row whose parent is missing, null or empty is a root.
 * `value` names the numeric field: leaves carry values, and a parent without
 * one takes the sum of its children's.
 *
 *     { name: "Engineering" }
 *     { name: "Platform", parent: "Engineering", headcount: 42 }
 *     { name: "Product", parent: "Engineering", headcount: 31 }
 *
 * Rows that cannot be placed are left out and listed in `problems`, rather
 * than thrown: a chart drawn from an export with one bad row still draws the
 * rest. They are a row with no name, a second row with a name already taken
 * (the first keeps it), a row whose parent names no row, and a row whose
 * ancestors loop back on themselves. A row under a row left out goes with it.
 *
 * Pure: nothing here draws, warns or knows which chart reads it.
 */
import { toNumber } from "./series.js";
import type { ChartDatum } from "./types.js";

/** The field a node's parent is read from when `parent` is not given. */
export const HIERARCHY_PARENT = "parent";

/** Which fields of each row make the hierarchy. */
export interface HierarchyFields {
  /** The field naming each node. Names are unique across the whole hierarchy. */
  index: string;
  /** The field holding the parent's name. Default `"parent"`; missing, null or `""` makes a root. */
  parent?: string;
  /**
   * The numeric field. A leaf's value is its own, missing or negative counted
   * as 0; a parent's is its own or its children's sum, whichever is larger,
   * since its children could not fit in less. Without it, each leaf counts 1.
   */
  value?: string;
}

/** One placed row. */
export interface HierarchyNode {
  /** The row's `index` field, as text. */
  name: string;
  row: ChartDatum;
  /** The row's place in the data. */
  position: number;
  parent: HierarchyNode | null;
  /** In the data's order. */
  children: HierarchyNode[];
  /** 0 for a root. */
  depth: number;
  /** The names from its root down to it, its own last. */
  path: readonly string[];
  /** See `HierarchyFields.value`: always finite and 0 or more. */
  value: number;
}

/** A row left out, and why. */
export interface HierarchyProblem {
  kind: "unnamed" | "duplicate" | "unknown-parent" | "cycle";
  row: ChartDatum;
  position: number;
  /** The row's name, when it has one. */
  name?: string;
  /** For `unknown-parent`, the parent it names. */
  parent?: string;
}

export interface ChartHierarchy {
  /** Rows with no parent, in the data's order. */
  roots: readonly HierarchyNode[];
  /** Every placed node, depth first: each parent before its children, siblings in the data's order. */
  nodes: readonly HierarchyNode[];
  byName: ReadonlyMap<string, HierarchyNode>;
  /** How many levels deep it goes: 1 for roots alone, 0 when empty. */
  height: number;
  /** The roots' values, summed. */
  total: number;
  /** Rows left out. Empty for a well-formed hierarchy. */
  problems: readonly HierarchyProblem[];
}

/** A name or a parent as text; null for nothing. */
function nameOf(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value);
  return text === "" ? null : text;
}

export function hierarchyOf(data: readonly ChartDatum[], fields: HierarchyFields): ChartHierarchy {
  const { index, value } = fields;
  const parentField = fields.parent ?? HIERARCHY_PARENT;
  const problems: HierarchyProblem[] = [];

  // Every named row, the first of each name.
  interface Entry {
    name: string;
    parent: string | null;
    row: ChartDatum;
    position: number;
  }
  const entries = new Map<string, Entry>();
  data.forEach((row, position) => {
    const name = nameOf(row[index]);
    if (name === null) {
      problems.push({ kind: "unnamed", row, position });
      return;
    }
    if (entries.has(name)) {
      problems.push({ kind: "duplicate", row, position, name });
      return;
    }
    entries.set(name, { name, parent: nameOf(row[parentField]), row, position });
  });

  // Each row's fate, settled by walking up from it: placed when the walk
  // reaches a root, left out when it reaches a missing name or comes back
  // round. Every row on the way shares it.
  const fate = new Map<string, "placed" | HierarchyProblem["kind"]>();
  const missing = new Map<string, string>();
  for (const start of entries.values()) {
    const trail: Entry[] = [];
    const onTrail = new Set<string>();
    let at: Entry | undefined = start;
    let verdict: "placed" | HierarchyProblem["kind"] | undefined;
    while (at && !verdict) {
      const known = fate.get(at.name);
      if (known) {
        verdict = known === "placed" ? "placed" : known;
        break;
      }
      if (onTrail.has(at.name)) {
        verdict = "cycle";
        break;
      }
      trail.push(at);
      onTrail.add(at.name);
      if (at.parent === null) {
        verdict = "placed";
        break;
      }
      const up = entries.get(at.parent);
      if (!up) {
        verdict = "unknown-parent";
        missing.set(at.name, at.parent);
        break;
      }
      at = up;
    }
    for (const entry of trail) fate.set(entry.name, verdict ?? "cycle");
  }
  for (const entry of entries.values()) {
    const kind = fate.get(entry.name);
    if (kind === "placed" || kind === undefined) continue;
    problems.push({
      kind,
      row: entry.row,
      position: entry.position,
      name: entry.name,
      ...(kind === "unknown-parent" ? { parent: missing.get(entry.name) ?? entry.parent! } : {}),
    });
  }
  problems.sort((a, b) => a.position - b.position);

  // The placed rows as nodes, linked in the data's order.
  const byName = new Map<string, HierarchyNode>();
  const placed = [...entries.values()].filter((e) => fate.get(e.name) === "placed");
  for (const entry of placed) {
    byName.set(entry.name, {
      name: entry.name,
      row: entry.row,
      position: entry.position,
      parent: null,
      children: [],
      depth: 0,
      path: [],
      value: 0,
    });
  }
  const roots: HierarchyNode[] = [];
  for (const entry of placed) {
    const node = byName.get(entry.name)!;
    if (entry.parent === null) {
      roots.push(node);
    } else {
      const parent = byName.get(entry.parent)!;
      node.parent = parent;
      parent.children.push(node);
    }
  }

  // Depth first, each parent before its children; then values, children first.
  const nodes: HierarchyNode[] = [];
  let height = 0;
  const visit = (node: HierarchyNode, depth: number, path: readonly string[]) => {
    node.depth = depth;
    node.path = [...path, node.name];
    height = Math.max(height, depth + 1);
    nodes.push(node);
    for (const child of node.children) visit(child, depth + 1, node.path);
  };
  for (const root of roots) visit(root, 0, []);
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i]!;
    const own = value === undefined ? null : toNumber(node.row[value]);
    if (node.children.length === 0) {
      node.value = value === undefined ? 1 : Math.max(0, own ?? 0);
    } else {
      const sum = node.children.reduce((total, child) => total + child.value, 0);
      node.value = own !== null && own > sum ? own : sum;
    }
  }

  return {
    roots,
    nodes,
    byName,
    height,
    total: roots.reduce((total, root) => total + root.value, 0),
    problems,
  };
}
