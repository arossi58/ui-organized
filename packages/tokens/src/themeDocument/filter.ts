/**
 * A theme.json with only some of its modes: `uiorg theme --modes …`, and the
 * Figma plugin's mode picker.
 *
 * Works on the token tree, not on CSS values, so aliases survive: the result
 * is a theme.json any reader takes, and reading it gives the same model as
 * reading the original with the same `filter` and `defaults`.
 */

import { isGroup, type Group } from "./dtcg.js";
import { isBuilderInputKey, writeBaseInputs, type BuilderInputs } from "./inputs.js";
import {
  BUILDER_EXTENSION,
  TOKEN_CATEGORIES,
  canonicalGroups,
  findGroup,
  findMode,
  type Mode,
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

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** `mode` with `overrides`, or without the field when there are none. */
function withOverrides(mode: Mode, overrides: Record<string, unknown>): Mode {
  const { overrides: _, ...rest } = mode;
  return Object.keys(overrides).length ? { ...rest, overrides } : rest;
}

/**
 * Re-base the builder inputs on the selected defaults.
 *
 * A group's default carries no overrides: it is the base. A group whose
 * default the options moved, a group folded to one mode among them, has its
 * new default's overrides moved into the base, and each of its other modes
 * records what it changes from that instead, the old default included.
 *
 * An earlier group's override of an input the new default sets is dropped, as
 * the new default's value used to beat it. For a folded group that is exact.
 * For a group that keeps other modes it is right wherever the new default
 * applies and an approximation elsewhere; only the inputs are approximate,
 * since every combination's token values are stored as they are.
 */
function rebaseInputs(
  doc: Group,
  before: readonly ModeGroup[],
  selected: readonly ModeGroup[],
): { ext: Group; groups: ModeGroup[] } {
  let base = readBuilderInputs(doc) as Record<string, unknown>;
  const groups = [...selected];
  let changed = false;
  groups.forEach((group, i) => {
    if (group.default === findGroup(before, group.id)?.default) return;
    const target = findMode(group, group.default)!;
    const moved = Object.fromEntries(
      Object.entries(target.overrides ?? {}).filter(([key]) => isBuilderInputKey(key)),
    );
    if (!Object.keys(moved).length) return;
    changed = true;
    const previous = base;
    base = { ...base, ...moved };
    groups[i] = {
      ...group,
      modes: group.modes.map((mode) => {
        const own = mode.overrides ?? {};
        const overrides: Record<string, unknown> = {};
        for (const key of new Set([...Object.keys(own), ...Object.keys(moved)])) {
          if (!isBuilderInputKey(key)) {
            overrides[key] = own[key];
            continue;
          }
          const value = key in own ? own[key] : previous[key];
          if (!same(value, base[key])) overrides[key] = value;
        }
        return withOverrides(mode, overrides);
      }),
    };
    for (let j = 0; j < i; j++) {
      const earlier = groups[j]!;
      groups[j] = {
        ...earlier,
        modes: earlier.modes.map((mode) =>
          mode.overrides
            ? withOverrides(
                mode,
                Object.fromEntries(
                  Object.entries(mode.overrides).filter(([key]) => !(key in moved)),
                ),
              )
            : mode,
        ),
      };
    }
  });
  const ext = builderExtension(doc);
  return { ext: changed ? writeBaseInputs(ext, base as BuilderInputs) : ext, groups };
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
