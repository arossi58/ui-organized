/**
 * The shape of a theme with modes.
 *
 * A theme carries one or more **mode groups**, each an independent axis with
 * its own modes: Color (Light, Dark, High contrast), Density (Default, Mobile),
 * Brand (Acme, Globex). Groups combine at runtime, one attribute per group on
 * the same element (`data-theme`, `data-density`, `data-brand`), so Dark and
 * Mobile together need no "Dark Mobile" mode of their own.
 *
 * Every theme has exactly one colour group, and its id is always `theme`. That
 * keeps `data-theme` meaning what it always has, and makes the attribute rule
 * `data-<group id>` hold without exception.
 *
 * Token values are stored per token **category**, keyed by the combination of
 * the groups that category depends on. Colours depend on the colour group (and
 * on a brand group, if one changes the brand colour); spacing depends on a
 * density group only if one of its modes changes the spacing. A category that
 * depends on no group has a single, unkeyed set of values.
 *
 * Pure and DOM-free: this runs in the CLI, the Vite plugin, the Theme Builder
 * and the Figma plugin's sandbox.
 */

/** The `$extensions` key the Theme Builder writes its parameters under. */
export const BUILDER_EXTENSION = "com.ui-organized.theme-builder";

/** The colour group's id, fixed so its attribute is always `data-theme`. */
export const COLOR_GROUP_ID = "theme";

/**
 * The token categories a theme stylesheet declares, in the order `:root` lists
 * them: colours, then typography, spacing, radius, component aliases and the
 * layout constants (`--dimension-*`, `--z-index-*`).
 */
export const TOKEN_CATEGORIES = [
  "color",
  "type",
  "spacing",
  "border-radius",
  "component",
  "dimension",
] as const;
export type TokenCategory = (typeof TOKEN_CATEGORIES)[number];

export type ColorScheme = "light" | "dark";
export type ContrastLevel = "standard" | "high";
export type ModeGroupKind = "color" | "brand" | "density" | "custom";

export interface Mode {
  /** Slug, unique within its group: the attribute value (`data-theme="dark"`). */
  id: string;
  /** Display name: the Figma mode name and the builder's label. */
  name: string;
  /** Colour modes only: which semantic map the mode starts from. */
  scheme?: ColorScheme;
  /** Colour modes only: `high` walks text and borders on to AAA. */
  contrast?: ContrastLevel;
  /**
   * A media query that selects this mode when the page sets no attribute for
   * its group, e.g. `(prefers-color-scheme: dark)` or `(pointer: coarse)`.
   */
  media?: string;
  /**
   * Modes of other groups only: the colour modes this one comes in, by id, in
   * the colour group's order. Omitted, it comes in every one. A brand with
   * only Light has no Dark combination in theme.json or Figma; a page asking
   * for it gets the brand's nearest colour mode instead (`resolveSelection`).
   */
  colorModes?: string[];
  /**
   * Theme Builder inputs this mode changes from the base, by input name
   * (`brandFamily`, `spacingBaseUnit`, …). A group's default mode has none: it
   * is the base.
   */
  overrides?: Record<string, unknown>;
}

export interface ModeGroup {
  /** Slug: the attribute is `data-<id>`. */
  id: string;
  name: string;
  kind: ModeGroupKind;
  /** The id of the mode a page gets when it sets no attribute for this group. */
  default: string;
  modes: Mode[];
}

/** One mode per group: group id → mode id. */
export type Selection = Record<string, string>;

/** Which modes to keep, per group: group id → mode ids. Unnamed groups keep all. */
export type ModeFilter = Record<string, readonly string[]>;

/** `--name → value`, in declaration order. */
export type VarMap = Record<string, string>;

/**
 * A theme read into CSS custom properties.
 *
 * `vars[category][comboKey]` holds the category's values for one combination of
 * the groups in `deps[category]` (see `comboKey`). A category with no deps has
 * a single entry under `""`.
 */
export interface ThemeModel {
  /** The theme's name, for headers and messages. */
  name: string;
  /** 1: the Light/Dark format every reader understands. 2: anything else. */
  version: 1 | 2;
  /** Every group, in canonical order (the colour group last). */
  groups: ModeGroup[];
  /** The groups each category's values vary by, in canonical order. */
  deps: Record<TokenCategory, string[]>;
  vars: Record<TokenCategory, Record<string, VarMap>>;
}

/**
 * Groups in canonical order: every other group as authored, the colour group
 * last. Precedence (a later group's overrides win), the nesting of mode-keyed
 * token groups in theme.json, and the order of a Figma mode name all follow it.
 */
export function canonicalGroups(groups: readonly ModeGroup[]): ModeGroup[] {
  return [
    ...groups.filter((g) => g.id !== COLOR_GROUP_ID),
    ...groups.filter((g) => g.id === COLOR_GROUP_ID),
  ];
}

/** The attribute a group is selected by. */
export function attributeFor(groupId: string): string {
  return `data-${groupId}`;
}

export function findGroup(groups: readonly ModeGroup[], id: string): ModeGroup | undefined {
  return groups.find((g) => g.id === id);
}

/** The colour group. Every valid theme has one; the readers enforce it. */
export function colorGroup(groups: readonly ModeGroup[]): ModeGroup {
  const group = findGroup(groups, COLOR_GROUP_ID);
  if (!group) throw new Error(`a theme needs a colour group with id "${COLOR_GROUP_ID}"`);
  return group;
}

export function findMode(group: ModeGroup, id: string): Mode | undefined {
  return group.modes.find((m) => m.id === id);
}

/**
 * The key a category's values are stored under for `selection`: the selected
 * mode of each group in `groupIds`, joined with `|`. `""` for no groups.
 */
export function comboKey(groupIds: readonly string[], selection: Selection): string {
  return groupIds.map((id) => selection[id] ?? "").join("|");
}

/** Every group's default mode. */
export function defaultSelection(groups: readonly ModeGroup[]): Selection {
  return Object.fromEntries(groups.map((g) => [g.id, g.default]));
}

/**
 * The colour modes every mode `selection` picks outside the colour group comes
 * in, in the colour group's order. Every colour mode when none restricts them.
 */
export function availableColorModes(groups: readonly ModeGroup[], selection: Selection): Mode[] {
  const color = findGroup(groups, COLOR_GROUP_ID);
  if (!color) return [];
  return color.modes.filter((c) =>
    groups.every((g) => {
      if (g.id === COLOR_GROUP_ID || selection[g.id] === undefined) return true;
      const allowed = findMode(g, selection[g.id]!)?.colorModes;
      return !allowed || allowed.includes(c.id);
    }),
  );
}

/**
 * Whether a combination exists: every mode it picks comes in its colour mode.
 * A selection without a colour mode always does.
 */
export function isAvailable(groups: readonly ModeGroup[], selection: Selection): boolean {
  const colorId = selection[COLOR_GROUP_ID];
  if (colorId === undefined) return true;
  return availableColorModes(groups, selection).some((m) => m.id === colorId);
}

/**
 * The combination a page asking for `selection` gets: `selection` itself when
 * it exists, else the same modes in the nearest colour mode they come in. The
 * same scheme and contrast first, then the same scheme, then the same
 * contrast, then the colour group's default, then the first.
 */
export function resolveSelection(groups: readonly ModeGroup[], selection: Selection): Selection {
  if (isAvailable(groups, selection)) return selection;
  const color = findGroup(groups, COLOR_GROUP_ID)!;
  const asked = findMode(color, selection[COLOR_GROUP_ID]!);
  const options = availableColorModes(groups, selection);
  const contrast = (m: Mode | undefined) => m?.contrast ?? "standard";
  const pick =
    options.find((m) => m.scheme === asked?.scheme && contrast(m) === contrast(asked)) ??
    options.find((m) => m.scheme === asked?.scheme && contrast(m) === "standard") ??
    options.find((m) => m.scheme === asked?.scheme) ??
    options.find((m) => contrast(m) === contrast(asked)) ??
    options.find((m) => m.id === color.default) ??
    options[0];
  return pick ? { ...selection, [COLOR_GROUP_ID]: pick.id } : selection;
}

/**
 * Every combination of the modes of `groupIds` (all groups when omitted), in
 * mode order with the first group varying slowest. One empty selection when
 * there are no groups. Combinations a mode doesn't come in (see `colorModes`)
 * are left out; `everyCombination` keeps them.
 */
export function combinations(
  groups: readonly ModeGroup[],
  groupIds?: readonly string[],
): Selection[] {
  return everyCombination(groups, groupIds).filter((s) => isAvailable(groups, s));
}

/** `combinations`, the ones no mode comes in included: what a page can ask for. */
export function everyCombination(
  groups: readonly ModeGroup[],
  groupIds?: readonly string[],
): Selection[] {
  const ids = groupIds ?? groups.map((g) => g.id);
  let out: Selection[] = [{}];
  for (const id of ids) {
    const group = findGroup(groups, id);
    if (!group) throw new Error(`unknown mode group "${id}"`);
    out = out.flatMap((sel) => group.modes.map((m) => ({ ...sel, [id]: m.id })));
  }
  return out;
}

/** "Acme · Dark": the selected modes' names in `groupIds` order. */
export function comboName(
  groups: readonly ModeGroup[],
  groupIds: readonly string[],
  selection: Selection,
): string {
  return groupIds
    .map((id) => {
      const group = findGroup(groups, id);
      const mode = group && findMode(group, selection[id] ?? "");
      return mode?.name ?? selection[id] ?? "";
    })
    .join(" · ");
}

/**
 * The groups of the implicit model every theme.json without `modeGroups`
 * describes: one colour group with Light and Dark. `system` is Light by
 * default, switching to Dark with the OS.
 */
export function implicitV1Groups(defaultMode: "light" | "dark" | "system" = "light"): ModeGroup[] {
  return [
    {
      id: COLOR_GROUP_ID,
      name: "Color",
      kind: "color",
      default: defaultMode === "dark" ? "dark" : "light",
      modes: [
        { id: "light", name: "Light", scheme: "light", contrast: "standard" },
        {
          id: "dark",
          name: "Dark",
          scheme: "dark",
          contrast: "standard",
          ...(defaultMode === "system" ? { media: "(prefers-color-scheme: dark)" } : {}),
        },
      ],
    },
  ];
}

/**
 * The colour mode an inverse section takes on a page in `mode`: the opposite
 * scheme at the same contrast, else the opposite scheme at standard contrast.
 * None when the group has no mode of the other scheme.
 */
export function inverseMode(group: ModeGroup, mode: Mode): Mode | undefined {
  if (!mode.scheme) return undefined;
  const other = mode.scheme === "light" ? "dark" : "light";
  const contrast = mode.contrast ?? "standard";
  const candidates = group.modes.filter((m) => m.scheme === other);
  return (
    candidates.find((m) => (m.contrast ?? "standard") === contrast) ??
    candidates.find((m) => (m.contrast ?? "standard") === "standard")
  );
}

/**
 * How a theme's default colour mode reads in a header or a message: the mode's
 * id, or `system` for the Light/Dark pair that follows the OS.
 */
export function describeColorDefault(groups: readonly ModeGroup[]): string {
  const group = colorGroup(groups);
  const followsOs = group.modes.some((m) => m.id !== group.default && m.media);
  return followsOs && group.modes.length === 2 && group.default === "light"
    ? "system"
    : group.default;
}

/**
 * One combination's values, every category merged in `:root` order: what a
 * page asking for `selection` gets, so a combination a brand doesn't come in
 * gives its nearest one's (`resolveSelection`).
 */
export function varsForSelection(model: ThemeModel, selection: Selection): VarMap {
  const resolved = resolveSelection(model.groups, selection);
  const out: VarMap = {};
  for (const category of TOKEN_CATEGORIES) {
    Object.assign(out, model.vars[category][comboKey(model.deps[category], resolved)] ?? {});
  }
  return out;
}
