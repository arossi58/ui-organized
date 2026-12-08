/**
 * Does every combination of modes declare every token the components read?
 *
 * A theme whose Globex · Dark combination lacks a token renders that token
 * from whatever an enclosing element set, which no check of the union of all
 * modes would notice. So coverage is checked per combination.
 */

import {
  combinations,
  comboName,
  varsForSelection,
  type Selection,
  type ThemeModel,
} from "./model.js";

export interface CombinationGap {
  selection: Selection;
  /** "Globex · Dark"; "" for a theme with one combination. */
  name: string;
  /** Required tokens the combination doesn't declare, in contract order. */
  missing: string[];
}

/**
 * The combinations missing any of `required`, each with what it lacks. Empty
 * when the theme covers the contract everywhere.
 */
export function missingPerCombination(
  model: ThemeModel,
  required: Iterable<string>,
): CombinationGap[] {
  const tokens = [...required];
  const ids = model.groups.map((g) => g.id);
  const gaps: CombinationGap[] = [];
  for (const selection of combinations(model.groups)) {
    const declared = varsForSelection(model, selection);
    const missing = tokens.filter((t) => !(t in declared));
    if (missing.length) {
      gaps.push({ selection, name: comboName(model.groups, ids, selection), missing });
    }
  }
  return gaps;
}

/** How many combinations of modes the theme has: those its brands don't come in aren't counted. */
export function combinationCount(model: ThemeModel): number {
  return combinations(model.groups).length;
}
