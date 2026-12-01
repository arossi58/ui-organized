/**
 * Themes saved in the Theme Builder ("Save to browser") appear here as linked
 * palette collections.
 *
 * The Theme Builder stores each theme as the DTCG tree `theme.json` exports, and
 * that tree already carries the full 24-step ramp of every colour family the
 * theme uses (`primitive.color.<group>.<step>`). A theme's collection is those
 * ramps for the groups in {@link THEME_GROUPS}, read verbatim, so the palette
 * tool shows exactly what the saved theme holds and never reaches into the
 * builder's own generators.
 *
 * A linked collection follows its theme:
 *
 *   - Saving the theme again refreshes every colour the user hasn't edited here.
 *     Editing a colour drops its `customStops` (see `updateBaseColor`), so a
 *     colour that still carries a full set is untouched. This is the same rule
 *     `refreshDesignSystemColors` applies to the UI Organized collection.
 *   - Deleting the theme removes the collection, unless the user edited it, in
 *     which case it is kept as an ordinary, unlinked collection.
 *   - Deleting the collection here only hides it. `dismissedThemes` remembers
 *     which save was hidden, and a newer save brings it back.
 *
 * Everything here is pure, so the generator's React state can stay a thin
 * caller and the rules can be tested without a DOM.
 */
import { CORE_STEPS } from "@ui-organized/utils";
import type { SavedTheme } from "../../theme-builder/utils/savedThemes";
import { refreshDesignSystemColors } from "../constants/defaultPalette";

/**
 * The primitive groups a theme's collection holds, in display order: the two
 * the builder chooses, then the status families the semantic tokens use (error,
 * success, info, info-secondary, caution, warning). The chart palette is left
 * out; its fourteen families are the same in every theme.
 */
export const THEME_GROUPS = [
  "brand",
  "neutral",
  "crimson",
  "lima",
  "cerulean",
  "caribbean",
  "candlelight",
  "cerise",
] as const;

/** 1200, the design system's primary weight, as in the UI Organized collection. */
const MAIN_STOP_INDEX = 11;

const HEX = /^#[0-9a-f]{6}$/i;

export interface PaletteColor {
  id: number;
  name: string;
  color: string;
  customStops?: string[];
  /** The theme primitive group this colour mirrors, for colours from a theme. */
  themeGroup?: string;
}

/** Same shape as the generator's `snapshotPalette()`. */
export interface PaletteSnapshot {
  baseColors: PaletteColor[];
  selectedColorId: number;
  numStops: number;
  mainStopIndex: number;
  colorMode: string;
  easingType: string;
  namingSystem: string;
  customIncrement: number;
  lightest: number;
  darkest: number;
  preservePerceptualBrightness: boolean;
  nextId: number;
}

export interface Collection {
  id: number;
  name: string;
  palette: PaletteSnapshot | null;
  presetId?: string;
  /** The saved theme this collection is linked to. */
  themeId?: string;
  /** The theme's `savedAt` this collection last synced from. */
  themeSavedAt?: number;
}

/** Hidden theme collections: theme id → the `savedAt` that was hidden. */
export type DismissedThemes = Record<string, number>;

interface ThemeRamp {
  group: string;
  stops: string[];
}

const titleCase = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

/**
 * The ramps of {@link THEME_GROUPS} in a saved theme's token tree. A group is
 * skipped unless it has a hex value for every core step, so a hand-edited or
 * partial theme yields whatever is usable rather than a broken ramp.
 */
export function themeRamps(theme: unknown): ThemeRamp[] {
  const groups = (theme as { primitive?: { color?: unknown } } | null)?.primitive?.color;
  if (!groups || typeof groups !== "object") return [];
  const ramps: ThemeRamp[] = [];
  for (const group of THEME_GROUPS) {
    const tokens = (groups as Record<string, unknown>)[group];
    if (!tokens || typeof tokens !== "object") continue;
    const stops = CORE_STEPS.map(
      (step) => ((tokens as Record<string, { $value?: unknown } | undefined>)[step])?.$value,
    );
    if (stops.every((hex): hex is string => typeof hex === "string" && HEX.test(hex))) {
      ramps.push({ group, stops });
    }
  }
  return ramps;
}

const colorFromRamp = (id: number, { group, stops }: ThemeRamp): PaletteColor => ({
  id,
  name: titleCase(group),
  color: stops[MAIN_STOP_INDEX]!,
  customStops: stops,
  themeGroup: group,
});

/**
 * A saved theme as a palette snapshot, or `null` when it holds no usable ramp.
 * Settings match the UI Organized collection: 24 stops named 100 to 2400, with
 * 1200 as the primary weight.
 */
export function paletteFromTheme(saved: Pick<SavedTheme, "theme">): PaletteSnapshot | null {
  const ramps = themeRamps(saved.theme);
  if (ramps.length === 0) return null;
  const baseColors = ramps.map((ramp, i) => colorFromRamp(i + 1, ramp));
  return {
    baseColors,
    selectedColorId: 1,
    numStops: CORE_STEPS.length,
    mainStopIndex: MAIN_STOP_INDEX,
    colorMode: "oklch",
    easingType: "linear",
    namingSystem: "custom",
    customIncrement: 100,
    lightest: 0.97,
    darkest: 0.07,
    preservePerceptualBrightness: false,
    nextId: baseColors.length + 1,
  };
}

/** A theme colour whose stops are still the theme's (it hasn't been edited here). */
export function isUntouchedThemeColor(color: PaletteColor): boolean {
  return (
    typeof color.themeGroup === "string" &&
    Array.isArray(color.customStops) &&
    color.customStops.length === CORE_STEPS.length
  );
}

/** Nothing in the collection differs from the theme: no edits, renames or additions. */
function isPristine(collection: Collection): boolean {
  const colors = collection.palette?.baseColors ?? [];
  return colors.every(
    (c) => isUntouchedThemeColor(c) && c.name === titleCase(c.themeGroup!),
  );
}

const sameStops = (a: string[] | undefined, b: string[]): boolean =>
  !!a && a.length === b.length && a.every((hex, i) => hex === b[i]);

/**
 * Bring a linked palette up to a newer save of its theme. Untouched colours take
 * the theme's new stops (keeping the user's id and name); untouched colours
 * whose group the theme no longer has are dropped; groups the palette lacks are
 * appended. Edited and user-added colours are left alone. Returns the same
 * object when nothing changed.
 */
function refreshPalette(palette: PaletteSnapshot, ramps: ThemeRamp[]): PaletteSnapshot {
  const stopsFor = new Map(ramps.map((r) => [r.group, r.stops]));
  let changed = false;
  let nextId = palette.nextId;

  const baseColors: PaletteColor[] = [];
  for (const color of palette.baseColors) {
    if (!isUntouchedThemeColor(color)) {
      baseColors.push(color);
      continue;
    }
    const stops = stopsFor.get(color.themeGroup!);
    if (!stops) {
      changed = true;
      continue;
    }
    if (sameStops(color.customStops, stops)) {
      baseColors.push(color);
      continue;
    }
    baseColors.push({ ...color, color: stops[MAIN_STOP_INDEX]!, customStops: stops });
    changed = true;
  }

  // Edited colours keep their group, so an edited Brand is never re-added.
  const present = new Set(palette.baseColors.map((c) => c.themeGroup).filter(Boolean));
  for (const ramp of ramps) {
    if (present.has(ramp.group)) continue;
    baseColors.push(colorFromRamp(nextId++, ramp));
    changed = true;
  }

  if (!changed || baseColors.length === 0) return palette;
  const selectedColorId = baseColors.some((c) => c.id === palette.selectedColorId)
    ? palette.selectedColorId
    : baseColors[0]!.id;
  return { ...palette, baseColors, selectedColorId, nextId };
}

function unlink(collection: Collection): Collection {
  const { themeId: _themeId, themeSavedAt: _themeSavedAt, ...rest } = collection;
  return rest;
}

export interface SyncResult {
  collections: Collection[];
  dismissedThemes: DismissedThemes;
  nextId: number;
  changed: boolean;
}

/**
 * Reconcile the palette tool's collections with the themes saved in this
 * browser. Pass the active collection with its live palette already snapshotted
 * in. Unchanged collections, palettes and the dismissed map come back as the
 * same objects, so the caller can tell by identity whether the active one moved.
 */
export function syncThemeCollections(
  collections: Collection[],
  savedThemes: SavedTheme[],
  { dismissedThemes = {}, nextId }: { dismissedThemes?: DismissedThemes; nextId: number },
): SyncResult {
  const themes = new Map(savedThemes.map((t) => [t.id, t]));
  let changed = false;

  // Linked collections: follow re-saves, drop or unlink on delete.
  const out: Collection[] = [];
  const removed: Collection[] = [];
  for (const c of collections) {
    if (!c.themeId) {
      out.push(c);
      continue;
    }
    const theme = themes.get(c.themeId);
    if (!theme) {
      changed = true;
      if (isPristine(c)) removed.push(c);
      else out.push(unlink(c));
      continue;
    }
    if (theme.savedAt === c.themeSavedAt && theme.name === c.name) {
      out.push(c);
      continue;
    }
    const ramps = themeRamps(theme.theme);
    const palette = c.palette && ramps.length > 0 ? refreshPalette(c.palette, ramps) : c.palette;
    out.push({ ...c, name: theme.name, themeSavedAt: theme.savedAt, palette });
    changed = true;
  }
  // The tool always needs one collection: keep the first removed one, unlinked.
  if (out.length === 0 && removed.length > 0) out.push(unlink(removed[0]!));

  // Hidden themes stay hidden for the save that was hidden. A newer save, or
  // the theme's deletion, clears the entry.
  let dismissedChanged = false;
  const dismissed: DismissedThemes = {};
  for (const [id, savedAt] of Object.entries(dismissedThemes)) {
    if (themes.get(id)?.savedAt === savedAt) dismissed[id] = savedAt;
    else dismissedChanged = true;
  }

  // Themes with no collection yet, in the builder's order (newest first).
  const maxId = out.reduce((m, c) => (c.id > m ? c.id : m), 0);
  let next = Math.max(nextId, maxId + 1);
  const linked = new Set(out.map((c) => c.themeId).filter(Boolean));
  for (const theme of savedThemes) {
    if (linked.has(theme.id) || theme.id in dismissed) continue;
    const palette = paletteFromTheme(theme);
    if (!palette) continue;
    out.push({ id: next++, name: theme.name, palette, themeId: theme.id, themeSavedAt: theme.savedAt });
    changed = true;
  }

  return {
    collections: changed ? out : collections,
    dismissedThemes: dismissedChanged ? dismissed : dismissedThemes,
    nextId: next,
    changed: changed || dismissedChanged,
  };
}

/** The theme's current stops for a colour, for Reset; `null` when it has none. */
export function resetStopsFromTheme(
  color: PaletteColor,
  theme: Pick<SavedTheme, "theme"> | undefined,
): string[] | null {
  if (!color.themeGroup || !theme) return null;
  return themeRamps(theme.theme).find((r) => r.group === color.themeGroup)?.stops ?? null;
}

/** The base colour for a ramp's stops (the primary weight). */
export const mainStop = (stops: string[]): string => stops[MAIN_STOP_INDEX]!;

/**
 * One collection read back from the palette tool's saved state, or `null` when
 * it is unusable. UI Organized colours are refreshed to today's ramps; preset
 * collections (published third-party scales) and theme collections (synced from
 * their theme instead) are not, since a theme colour can share an id and name
 * with a design-system one.
 */
export function reviveCollection(stored: unknown): Collection | null {
  const c = stored as Partial<Collection> | null;
  if (!c || typeof c !== "object" || !c.palette || typeof c.id !== "number") return null;
  const presetId = typeof c.presetId === "string" ? c.presetId : undefined;
  const themeId = typeof c.themeId === "string" ? c.themeId : undefined;
  const themeSavedAt = typeof c.themeSavedAt === "number" ? c.themeSavedAt : undefined;
  const palette =
    !presetId && !themeId && Array.isArray(c.palette.baseColors)
      ? { ...c.palette, baseColors: refreshDesignSystemColors(c.palette.baseColors) }
      : c.palette;
  return {
    id: c.id,
    name: typeof c.name === "string" ? c.name : "Collection",
    palette,
    ...(presetId ? { presetId } : {}),
    ...(themeId ? { themeId, themeSavedAt } : {}),
  };
}
