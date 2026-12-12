/**
 * What a hierarchy chart's marks are drawn from, shared by the treemap's tiles
 * and the sunburst's arcs: one flat list of the nodes shown, each naming its
 * parent, turned back into a d3 hierarchy for d3's own layouts (`treemap`,
 * `partition`), the ones Unovis' Treemap and NestedDonut lay out with.
 *
 * Every node's value is its own, not the sum d3 would make of its children's:
 * a parent can hold more than its children (`hierarchyOf` never lets it hold
 * less), and the rest of it is left empty, so a part reads at its true share.
 */
import { hierarchy, type HierarchyNode } from "d3-hierarchy";

/** One node, as the marks see it. */
export interface HierarchyMark {
  /** Its name, unique across the hierarchy: the join key and the step's key. */
  key: string;
  /** Its parent's key, or null for a top-level branch. */
  parent: string | null;
  /** 0 or more; at least its children's sum. */
  value: number;
  colorVar: string;
  /** The top-level branch it is in, for the legend's isolate. */
  branch: string;
  /** Its name, written inside it where it fits; none when labels are off. */
  label?: string;
  /** A second line under the name, its value, where it fits. */
  detail?: string;
}

/** A node of the rebuilt hierarchy. The root has no mark. */
export interface MarkBox {
  mark: HierarchyMark | null;
  children: MarkBox[];
}

/**
 * The marks as a d3 hierarchy under one root worth `total`, each node's value
 * its own. A mark whose parent is not among them is a top-level branch.
 */
export function markHierarchy(
  marks: readonly HierarchyMark[],
  total: number,
): HierarchyNode<MarkBox> {
  const root: MarkBox = { mark: null, children: [] };
  const boxes = new Map<string, MarkBox>();
  for (const mark of marks) boxes.set(mark.key, { mark, children: [] });
  for (const mark of marks) {
    const parent = mark.parent === null ? undefined : boxes.get(mark.parent);
    (parent ?? root).children.push(boxes.get(mark.key)!);
  }
  const own = (box: MarkBox) => (box.mark ? box.mark.value : total);
  // d3 sums each node's own accessor with its children's, so each gives only
  // what its children leave over.
  return hierarchy(root, (box) => (box.children.length ? box.children : null)).sum((box) =>
    Math.max(0, own(box) - box.children.reduce((sum, child) => sum + own(child), 0)),
  );
}
