/**
 * Which colour modes each brand comes in, as the Themes page edits them: a
 * Light switch, a Dark switch and "Include high contrast" per brand.
 *
 * The colour group holds every colour mode some brand comes in, and each brand
 * lists its own when it doesn't come in all of them (`Mode.colorModes`), so a
 * brand with Light alone has no Dark in theme.json or Figma. Pure: the store
 * calls these and keeps what they return.
 */

import {
  COLOR_GROUP_ID,
  availableColorModes,
  combinations,
  defaultSelection,
  findGroup,
  findMode,
  isAvailable,
  resolveSelection,
  type ColorScheme,
  type ContrastLevel,
  type Mode,
  type ModeGroup,
  type Selection,
} from "@ui-organized/tokens/theme-document";

/** A brand's switches on the Themes page. */
export interface BrandColors {
  light: boolean;
  dark: boolean;
  highContrast: boolean;
}

const SCHEMES: readonly ColorScheme[] = ["light", "dark"];
const contrastOf = (m: Mode): ContrastLevel => m.contrast ?? "standard";

/** The colour modes the builder makes, by scheme and contrast. */
const MADE: Record<ContrastLevel, Record<ColorScheme, { id: string; name: string }>> = {
  standard: { light: { id: "light", name: "Light" }, dark: { id: "dark", name: "Dark" } },
  high: {
    light: { id: "light-high-contrast", name: "Light high contrast" },
    dark: { id: "dark-high-contrast", name: "Dark high contrast" },
  },
};

/** The group whose modes are brands, if the theme has one. */
export function brandGroup(groups: readonly ModeGroup[]): ModeGroup | undefined {
  return groups.find((g) => g.kind === "brand");
}

/**
 * The colour modes a brand comes in, in the colour group's order. `brand` is a
 * mode of the brand group; without one, the theme's own colour modes.
 */
export function brandColorModes(groups: readonly ModeGroup[], brand?: string): Mode[] {
  const brands = brandGroup(groups);
  return availableColorModes(groups, brands ? { [brands.id]: brand ?? brands.default } : {});
}

/** A brand's switches, read from the colour modes it comes in. */
export function brandColors(groups: readonly ModeGroup[], brand?: string): BrandColors {
  const modes = brandColorModes(groups, brand);
  const has = (scheme: ColorScheme) =>
    modes.some((m) => m.scheme === scheme && contrastOf(m) === "standard");
  return {
    light: has("light"),
    dark: has("dark"),
    highContrast: modes.some((m) => contrastOf(m) === "high"),
  };
}

/** Standard contrast first, then light before dark; otherwise as they were. */
function rank(m: Mode): number {
  return (contrastOf(m) === "high" ? 2 : 0) + (m.scheme === "dark" ? 1 : 0);
}

/**
 * The colour group's media queries, as the builder sets them. A theme that
 * follows the OS colour scheme switches to the other scheme's mode with
 * `prefers-color-scheme`, and to each scheme's high-contrast mode with that
 * and `prefers-contrast: more`; one that doesn't switches to the default
 * scheme's high-contrast mode with `prefers-contrast: more` alone. Modes the
 * builder doesn't make keep theirs.
 */
export function withColorMedia(groups: readonly ModeGroup[], followOs: boolean): ModeGroup[] {
  return groups.map((group) => {
    if (group.id !== COLOR_GROUP_ID) return group;
    const def = findMode(group, group.default);
    const firstOf = (scheme: ColorScheme, contrast: ContrastLevel) =>
      group.modes.find((m) => m.scheme === scheme && contrastOf(m) === contrast);
    return {
      ...group,
      modes: group.modes.map((mode) => {
        if (mode.id === group.default || !mode.scheme) return mode;
        if (mode !== firstOf(mode.scheme, contrastOf(mode))) return mode;
        let media: string | undefined;
        if (contrastOf(mode) === "standard") {
          if (followOs && mode.scheme !== def?.scheme) {
            media = `(prefers-color-scheme: ${mode.scheme})`;
          }
        } else if (followOs) {
          media = `(prefers-color-scheme: ${mode.scheme}) and (prefers-contrast: more)`;
        } else if (mode.scheme === def?.scheme) {
          media = "(prefers-contrast: more)";
        }
        const { media: _, ...rest } = mode;
        return media ? { ...rest, media } : rest;
      }),
    };
  });
}

/**
 * The groups with one brand's switches set. The colour group gains any mode a
 * switch needs (Light, Dark, Light and Dark high contrast) and loses any no
 * brand comes in any more; the default colour mode stays one the default
 * brand comes in. A brand needs Light or Dark: asking for neither changes
 * nothing.
 */
export function withBrandColors(
  groups: readonly ModeGroup[],
  brand: string | undefined,
  colors: BrandColors,
  followOs: boolean,
): ModeGroup[] {
  if (!colors.light && !colors.dark) return [...groups];
  const color = findGroup(groups, COLOR_GROUP_ID);
  if (!color) return [...groups];
  const brands = brandGroup(groups);
  const target = brands ? (brand ?? brands.default) : undefined;

  // The colour modes, with any the switches need made.
  const modes = [...color.modes];
  const modeFor = (scheme: ColorScheme, contrast: ContrastLevel): Mode => {
    const existing = modes.find((m) => m.scheme === scheme && contrastOf(m) === contrast);
    if (existing) return existing;
    const made = MADE[contrast][scheme];
    let id = made.id;
    for (let n = 2; modes.some((m) => m.id === id); n++) id = `${made.id}-${n}`;
    const mode: Mode = { id, name: made.name, scheme, contrast };
    modes.push(mode);
    return mode;
  };

  // The brand's colour modes: what it had of each scheme and contrast it keeps,
  // else the colour group's, else a new one.
  const had = brandColorModes(groups, target);
  const wanted = new Set<string>();
  for (const scheme of SCHEMES) {
    if (!colors[scheme]) continue;
    for (const contrast of colors.highContrast
      ? (["standard", "high"] as const)
      : ["standard" as const]) {
      const own = had.filter((m) => m.scheme === scheme && contrastOf(m) === contrast);
      for (const m of own.length ? own : [modeFor(scheme, contrast)]) wanted.add(m.id);
    }
  }

  // Every brand's list, this one's replaced; the colour group is their union.
  const lists = new Map<string | undefined, string[]>();
  for (const b of brands ? brands.modes.map((m) => m.id) : [undefined]) {
    lists.set(b, b === target ? [...wanted] : brandColorModes(groups, b).map((m) => m.id));
  }
  const used = new Set([...lists.values()].flat());
  const kept = modes
    .filter((m) => used.has(m.id))
    .map((m, i) => ({ m, i }))
    .sort((a, b) => rank(a.m) - rank(b.m) || a.i - b.i)
    .map(({ m }) => m);
  const ids = kept.map((m) => m.id);

  // The default colour mode has to be one the default brand comes in.
  const defaultList = lists.get(brands?.default)!;
  let colorDefault = color.default;
  if (!defaultList.includes(colorDefault)) {
    const was = findMode(color, color.default);
    const candidates = kept.filter((m) => defaultList.includes(m.id));
    colorDefault = (
      candidates.find((m) => m.scheme === was?.scheme && contrastOf(m) === "standard") ??
      candidates.find((m) => contrastOf(m) === "standard") ??
      candidates[0]!
    ).id;
  }

  const next = groups.map((group) => {
    if (group.id === COLOR_GROUP_ID) return { ...group, default: colorDefault, modes: kept };
    if (group !== brands) return group;
    return {
      ...group,
      modes: group.modes.map((mode) => {
        const { colorModes: _, ...rest } = mode;
        const list = ids.filter((id) => lists.get(mode.id)!.includes(id));
        return list.length === ids.length ? rest : { ...rest, colorModes: list };
      }),
    };
  });
  return withColorMedia(next, followOs);
}

/**
 * Groups made consistent after a change: a group other than the colour group
 * left with one mode is folded away, the colour group keeping only the colour
 * modes that mode came in; lists lose colour modes that are gone, and drop
 * when they name them all; colour modes no combination comes in go; and the
 * default colour mode is one the default modes come in.
 */
export function normalizeModes(groups: readonly ModeGroup[]): ModeGroup[] {
  let color = findGroup(groups, COLOR_GROUP_ID);
  if (!color) return [...groups];
  const folded = groups.filter((g) => g.id !== COLOR_GROUP_ID && g.modes.length === 1);
  let colorModes = color.modes;
  for (const group of folded) {
    const only = group.modes[0]!.colorModes;
    if (only) colorModes = colorModes.filter((m) => only.includes(m.id));
  }
  if (!colorModes.length) colorModes = color.modes;
  let out = groups
    .filter((g) => !folded.includes(g))
    .map((group) => {
      if (group.id === COLOR_GROUP_ID) return { ...group, modes: colorModes };
      return {
        ...group,
        modes: group.modes.map((mode) => {
          if (!mode.colorModes) return mode;
          const { colorModes: list, ...rest } = mode;
          const left = colorModes.map((m) => m.id).filter((id) => list.includes(id));
          return left.length && left.length < colorModes.length
            ? { ...rest, colorModes: left }
            : rest;
        }),
      };
    });

  // Colour modes no combination of the other groups comes in.
  const others = out.filter((g) => g.id !== COLOR_GROUP_ID);
  const used = new Set(
    combinations(others).flatMap((s) => availableColorModes(out, s).map((m) => m.id)),
  );
  if (used.size < colorModes.length) {
    return normalizeModes(
      out.map((g) =>
        g.id === COLOR_GROUP_ID ? { ...g, modes: g.modes.filter((m) => used.has(m.id)) } : g,
      ),
    );
  }

  color = findGroup(out, COLOR_GROUP_ID)!;
  const defaults = defaultSelection(out);
  if (!color.modes.some((m) => m.id === color!.default) || !isAvailable(out, defaults)) {
    const pick = resolveSelection(out, {
      ...defaults,
      [COLOR_GROUP_ID]: color.modes.some((m) => m.id === color!.default)
        ? color.default
        : color.modes[0]!.id,
    });
    out = out.map((g) => (g.id === COLOR_GROUP_ID ? { ...g, default: pick[COLOR_GROUP_ID]! } : g));
  }
  return out;
}

/**
 * The colour mode the eye toggle switches to: the same scheme at the other
 * contrast, if the brand `selection` picks comes in it.
 */
export function contrastPartner(
  groups: readonly ModeGroup[],
  selection: Selection,
): Mode | undefined {
  const color = findGroup(groups, COLOR_GROUP_ID);
  const current = color && findMode(color, selection[COLOR_GROUP_ID] ?? color.default);
  if (!current) return undefined;
  const other: ContrastLevel = contrastOf(current) === "high" ? "standard" : "high";
  return availableColorModes(groups, selection).find(
    (m) => m.scheme === current.scheme && contrastOf(m) === other,
  );
}

/** Whether the colour mode `selection` picks is a high-contrast one. */
export function isHighContrast(groups: readonly ModeGroup[], selection: Selection): boolean {
  const color = findGroup(groups, COLOR_GROUP_ID);
  const current = color && findMode(color, selection[COLOR_GROUP_ID] ?? color.default);
  return !!current && contrastOf(current) === "high";
}

/** The standard-contrast mode a selection shows, high contrast or not. */
export function standardColorMode(
  groups: readonly ModeGroup[],
  selection: Selection,
): Mode | undefined {
  const color = findGroup(groups, COLOR_GROUP_ID);
  const current = color && findMode(color, selection[COLOR_GROUP_ID] ?? color.default);
  if (!current || contrastOf(current) === "standard") return current;
  return contrastPartner(groups, selection) ?? current;
}
