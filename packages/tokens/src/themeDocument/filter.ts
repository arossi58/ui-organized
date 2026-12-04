/**
 * A theme.json with only some of its modes: `uiorg theme --modes …`, and the
 * Figma plugin's mode picker.
 *
 * Works on the token tree, not on CSS values, so aliases survive: the result
 * is a theme.json any reader takes, and reading it gives the same model as
 * reading the original with the same `filter` and `defaults`.
 */

import { isGroup, type Group } from "./dtcg.js";
import { effectiveInputs, isBuilderInputKey, readBaseInputs, writeBaseInputs } from "./inputs.js";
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
  readDocumentModes,
  readThemeDocument,
  selectGroups,
  type ReadThemeOptions,
} from "./read.js";
import { nestByDeps, nestingPath, subtreeAt } from "./tree.js";
import { pruneOrphanedPrimitives, withModes } from "./write.js";

export type FilterOptions = Pick<ReadThemeOptions, "filter" | "defaults">;

/**
 * Fold single-mode groups into the base: their mode's overrides become base
 * inputs, and an earlier group's override of the same input is dropped, since
 * the folded group's value used to win over it.
 */
function foldOverrides(
  ext: Group,
  defaultType: unknown,
  kept: readonly ModeGroup[],
  folded: readonly ModeGroup[],
): { ext: Group; groups: ModeGroup[] } {
  const withOverrides = folded.filter((g) => Object.keys(g.modes[0]!.overrides ?? {}).length);
  if (!withOverrides.length) return { ext, groups: [...kept] };

  const all = canonicalGroups([...kept, ...folded]);
  const foldedSelection: Selection = Object.fromEntries(folded.map((g) => [g.id, g.modes[0]!.id]));
  // The base as the folded groups leave it: the old base with their overrides.
  const base = effectiveInputs(
    readBaseInputs(ext, defaultType),
    all.filter((g) => folded.includes(g)),
    foldedSelection,
  );
  const rank = (g: ModeGroup) => all.indexOf(g);
  const groups = kept.map((group) => {
    const shadowing = new Set<string>(
      folded
        .filter((f) => rank(f) > rank(group))
        .flatMap((f) => Object.keys(f.modes[0]!.overrides ?? {}).filter(isBuilderInputKey)),
    );
    if (!shadowing.size) return group;
    return {
      ...group,
      modes: group.modes.map((m) => {
        if (!m.overrides) return m;
        const overrides = Object.fromEntries(
          Object.entries(m.overrides).filter(([k]) => !shadowing.has(k)),
        );
        const { overrides: _, ...rest } = m;
        return Object.keys(overrides).length ? { ...rest, overrides } : rest;
      }),
    };
  });
  return { ext: writeBaseInputs(ext, base), groups };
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

  const defaults = Object.fromEntries(selected.map((g) => [g.id, g.default]));
  const defaultType = subtreeAt(next.type, nestingPath(tokenModes.type, defaults));
  const ext = builderExtension(doc);
  const foldedResult = foldOverrides(ext, defaultType, kept, folded);
  const withExt: Group = {
    ...next,
    $extensions: {
      ...(isGroup(doc.$extensions) ? doc.$extensions : {}),
      [BUILDER_EXTENSION]: foldedResult.ext,
    },
  };
  return pruneOrphanedPrimitives(
    doc,
    withModes(withExt, canonicalGroups(foldedResult.groups), tokenModes),
  );
}
