/**
 * Mode-keyed token trees.
 *
 * In a theme with mode groups, a category that varies by groups nests its
 * tokens one level per group, in the order `tokenModes` lists them:
 *
 *   color.globex.dark.surface.base      color varies by brand, then theme
 *   spacing.mobile.space-01             spacing varies by density
 *   dimension.06                        never varies
 *
 * These helpers walk and build that nesting. They copy token objects as they
 * are, aliases included, so a tree taken apart and put back together is the
 * same tree.
 */

import { isGroup, type Group } from "./dtcg.js";
import { findGroup, isAvailable, type ModeGroup, type Selection } from "./model.js";

/** The node at `path` under `root`, or `undefined`. */
export function subtreeAt(root: unknown, path: readonly string[]): unknown {
  let node = root;
  for (const key of path) node = isGroup(node) ? node[key] : undefined;
  return node;
}

/** The nesting path of `selection` in a tree keyed by `groupIds`. */
export function nestingPath(groupIds: readonly string[], selection: Selection): string[] {
  return groupIds.map((id) => selection[id] ?? "");
}

/**
 * Build a tree nested by `groupIds`, in mode order, from one subtree per
 * combination. With no groups it is the single subtree itself. A combination
 * a mode doesn't come in (see `Mode.colorModes`) gets no subtree.
 */
export function nestByDeps(
  groups: readonly ModeGroup[],
  groupIds: readonly string[],
  subtreeFor: (selection: Selection) => Group,
): Group {
  const build = (depth: number, selection: Selection): Group | undefined => {
    if (depth === groupIds.length) {
      return isAvailable(groups, selection) ? subtreeFor(selection) : undefined;
    }
    const id = groupIds[depth]!;
    const group = findGroup(groups, id);
    if (!group) throw new Error(`unknown mode group "${id}"`);
    const out: Group = {};
    for (const mode of group.modes) {
      const node = build(depth + 1, { ...selection, [id]: mode.id });
      if (node) out[mode.id] = node;
    }
    return depth && !Object.keys(out).length ? undefined : out;
  };
  return build(0, {}) ?? {};
}
