/**
 * Which existing Figma mode becomes which of the theme's modes.
 *
 * A mode's id is what a frame's pinned mode points at, so an import keeps
 * every id it can rather than adding a mode and orphaning the old one. In
 * order, a mode the theme wants is matched with:
 *
 * 1. the mode this plugin recorded for it (collection plugin data `uio:modes`),
 * 2. a mode with its name,
 * 3. a mode that was its combination before the collection gained or lost a
 *    group: "Light" becomes "Acme · Light" when Semantic starts varying by
 *    brand, Acme being the default brand,
 * 4. the only mode of a collection that has never had real ones ("Mode 1",
 *    "Value"),
 *
 * and is added otherwise. Modes nothing claims are left where they are and
 * reported: deleting a designer's mode is not an import's call.
 *
 * Pure: importTheme applies the result, planImport previews it.
 */

import {
  comboKey,
  defaultSelection,
  type ModeGroup,
  type Selection,
} from "@ui-organized/tokens/theme-document";
import { COMBO_SEPARATOR, VALUE_MODE, type ModeSpec } from "./collections";

/** Collection plugin-data key for the record below. */
export const MODES_KEY = "uio:modes";

/** What an import recorded on a collection: its groups, and each Figma mode's combination. */
export interface StoredModes {
  v: 1;
  deps: string[];
  /** Figma mode id → combination key over `deps`. */
  modes: Record<string, string>;
}

export interface ExistingMode {
  modeId: string;
  name: string;
}

export type ModeAction =
  | { spec: ModeSpec; kind: "keep"; modeId: string }
  | { spec: ModeSpec; kind: "rename"; modeId: string; from: string }
  | { spec: ModeSpec; kind: "add" };

export interface Reconciliation {
  /** One per mode the theme wants, in its order (the default first). */
  actions: ModeAction[];
  /** Existing modes the theme has no place for. */
  extra: ExistingMode[];
}

/** A Figma mode Figma names itself: a new collection's only mode, or one this plugin left unvaried. */
export const PLACEHOLDER = /^Mode( 1)?$/;

/** Read `uio:modes`, or undefined when it's absent or not ours. */
export function parseStoredModes(raw: string): StoredModes | undefined {
  if (!raw) return undefined;
  try {
    const data = JSON.parse(raw) as Partial<StoredModes>;
    if (data.v !== 1 || !Array.isArray(data.deps) || !data.modes || typeof data.modes !== "object")
      return undefined;
    return { v: 1, deps: data.deps.map(String), modes: data.modes as Record<string, string> };
  } catch {
    return undefined;
  }
}

/** The selection a stored key stands for. */
function selectionFromKey(deps: readonly string[], key: string): Selection {
  if (!deps.length) return {};
  const parts = key.split("|");
  return Object.fromEntries(deps.map((id, i) => [id, parts[i] ?? ""]));
}

/**
 * The combination a mode's name spells, over whichever groups it names:
 * "Acme · Light" → { brand: "acme", theme: "light" }. Each part matches a
 * mode's name or id, case aside. A part no group has is skipped, as a group the
 * theme has since dropped ("Acme" once there's one brand). Undefined when no
 * part matches, a part matches two groups, or two parts name the same group.
 */
export function selectionFromName(
  groups: readonly ModeGroup[],
  name: string,
): Selection | undefined {
  if (name === VALUE_MODE) return {};
  const selection: Selection = {};
  for (const part of name.split(COMBO_SEPARATOR).map((p) => p.trim().toLowerCase())) {
    const matches = (m: { id: string; name: string }) =>
      m.name.toLowerCase() === part || m.id === part;
    const owners = groups.filter((g) => g.modes.some(matches));
    if (owners.length === 0) continue;
    if (owners.length > 1) return undefined;
    const group = owners[0]!;
    if (selection[group.id]) return undefined;
    selection[group.id] = group.modes.find(matches)!.id;
  }
  return Object.keys(selection).length ? selection : undefined;
}

/**
 * Where a mode for `selection` lands among `deps`: groups it doesn't name take
 * their default, and a group it names that `deps` no longer has must have
 * been at its default, or the mode has no place (Globex · Dark, once Semantic
 * stops varying by brand, isn't Dark: Acme · Dark is). A group the theme no
 * longer has at all can't say which mode was its default, so it is ignored
 * and the first mode to claim a combination keeps it: modes sit in import
 * order, the default first.
 */
function carriedKey(
  groups: readonly ModeGroup[],
  deps: readonly string[],
  selection: Selection,
): string | undefined {
  const defaults = defaultSelection(groups);
  const known: Selection = {};
  for (const [id, mode] of Object.entries(selection)) {
    if (!(id in defaults)) continue;
    if (!deps.includes(id) && mode !== defaults[id]) return undefined;
    known[id] = mode;
  }
  return comboKey(deps, { ...defaults, ...known });
}

export function reconcileModes(
  existing: readonly ExistingMode[],
  stored: StoredModes | undefined,
  specs: readonly ModeSpec[],
  groups: readonly ModeGroup[],
  deps: readonly string[],
): Reconciliation {
  const assigned = new Map<string, ExistingMode>(); // spec key → mode
  const claimed = new Set<string>(); // mode ids
  const byKey = new Map(specs.map((s) => [s.key, s] as const));
  const claim = (key: string, mode: ExistingMode) => {
    if (assigned.has(key) || claimed.has(mode.modeId) || !byKey.has(key)) return false;
    assigned.set(key, mode);
    claimed.add(mode.modeId);
    return true;
  };
  const sameDeps = stored !== undefined && stored.deps.join("|") === deps.join("|");

  // 1. The record, when the collection's groups are unchanged.
  if (stored && sameDeps) {
    for (const mode of existing) {
      const key = stored.modes[mode.modeId];
      if (key !== undefined) claim(key, mode);
    }
  }
  // 2. Names.
  for (const spec of specs) {
    const mode = existing.find((m) => m.name === spec.name && !claimed.has(m.modeId));
    if (mode) claim(spec.key, mode);
  }
  // 3. Combinations carried across a change of groups: from the record, else from the name.
  for (const mode of existing) {
    if (claimed.has(mode.modeId)) continue;
    const recorded = stored?.modes[mode.modeId];
    const selection =
      recorded !== undefined && stored
        ? selectionFromKey(stored.deps, recorded)
        : selectionFromName(groups, mode.name);
    if (!selection) continue;
    const key = carriedKey(groups, deps, selection);
    if (key !== undefined) claim(key, mode);
  }
  // 4. A collection's placeholder mode becomes its first mode.
  const only = existing.length === 1 ? existing[0]! : undefined;
  if (
    only &&
    !claimed.has(only.modeId) &&
    (PLACEHOLDER.test(only.name) || only.name === VALUE_MODE)
  ) {
    const first = specs.find((s) => !assigned.has(s.key));
    if (first) claim(first.key, only);
  }

  const actions = specs.map((spec): ModeAction => {
    const mode = assigned.get(spec.key);
    if (!mode) return { spec, kind: "add" };
    return mode.name === spec.name
      ? { spec, kind: "keep", modeId: mode.modeId }
      : { spec, kind: "rename", modeId: mode.modeId, from: mode.name };
  });
  return { actions, extra: existing.filter((m) => !claimed.has(m.modeId)) };
}

/** The record to store after an import wrote `written`. */
export function storedModes(
  deps: readonly string[],
  written: ReadonlyArray<{ key: string; modeId: string }>,
): StoredModes {
  return {
    v: 1,
    deps: [...deps],
    modes: Object.fromEntries(written.map((w) => [w.modeId, w.key])),
  };
}
