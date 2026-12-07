/**
 * A theme.json with only some of its modes: `uiorg theme --modes …`, and the
 * Figma plugin's mode picker.
 *
 * Works on the token tree, not on CSS values, so aliases survive: the result
 * is a theme.json any reader takes, and reading it gives the same model as
 * reading the original with the same `filter` and `defaults`.
 */

import { isGroup, type Group } from "./dtcg.js";
import { rebaseModes, writeBaseInputs } from "./inputs.js";
import {
  BUILDER_EXTENSION,
  TOKEN_CATEGORIES,
  canonicalGroups,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "./model.js";
import {
  builderExtension,
  foldedGroups,
  readBuilderInputs,
  readDocumentModes,
  readThemeDocument,
  selectGroups,
  type ReadThemeOptions,
} from "./read.js";
import { nestByDeps, nestingPath, subtreeAt } from "./tree.js";
import { pruneOrphanedPrimitives, withModes } from "./write.js";

export type FilterOptions = Pick<ReadThemeOptions, "filter" | "defaults">;

/**
 * Re-base the document's builder inputs on the selected defaults: see
 * `rebaseModes`. The extension is rewritten only when an input moved.
 */
function rebaseInputs(
  doc: Group,
  before: readonly ModeGroup[],
  selected: readonly ModeGroup[],
): { ext: Group; groups: ModeGroup[] } {
  const rebased = rebaseModes(readBuilderInputs(doc), before, selected);
  const ext = builderExtension(doc);
  return {
    ext: rebased.moved.length ? writeBaseInputs(ext, rebased.base) : ext,
    groups: rebased.groups,
  };
}

/**
 * The theme.json with only the modes `options.filter` keeps, the defaults
 * `options.defaults` names, and every group other than the colour group that
 * is left with one mode folded away. Written in the Light/Dark format when the
 * result fits it. Throws a `ThemeDocumentError` for an unknown group or mode,
 * or a document that doesn't read.
 */
export function filterDocument(input: unknown, options: FilterOptions): Group {
  // Read it whole first, so a broken document fails here with its own errors.
  readThemeDocument(input);
  const doc = input as Group;
  const modes = readDocumentModes(doc);
  const selected = selectGroups(modes.groups, options);
  const folded = foldedGroups(selected);
  const kept = selected.filter((g) => !folded.includes(g));
  const foldedSelection: Selection = Object.fromEntries(folded.map((g) => [g.id, g.modes[0]!.id]));

  const tokenModes = {} as Record<TokenCategory, string[]>;
  const next: Group = { ...doc };
  for (const category of TOKEN_CATEGORIES) {
    const nesting = modes.tokenModes[category];
    const remaining = nesting.filter((id) => !folded.some((g) => g.id === id));
    tokenModes[category] = remaining;
    if (!nesting.length || !(category in doc)) continue;
    next[category] = nestByDeps(kept, remaining, (selection) => {
      const node = subtreeAt(
        doc[category],
        nestingPath(nesting, { ...selection, ...foldedSelection }),
      );
      return isGroup(node) ? node : {};
    });
  }

  const rebased = rebaseInputs(doc, modes.groups, selected);
  const withExt: Group = {
    ...next,
    $extensions: {
      ...(isGroup(doc.$extensions) ? doc.$extensions : {}),
      [BUILDER_EXTENSION]: rebased.ext,
    },
  };
  const keptGroups = rebased.groups.filter((g) => kept.some((k) => k.id === g.id));
  return pruneOrphanedPrimitives(doc, withModes(withExt, canonicalGroups(keptGroups), tokenModes));
}
