/**
 * The Theme Builder's parametric inputs, as theme.json records them.
 *
 * A mode's `overrides` are these inputs by name (`brandFamily`,
 * `spacingBaseUnit`, …), never derived values: ramps, scales and steps are
 * always recomputed from them. Which inputs a group's modes override decides
 * which token categories vary by that group (`staticDeps`), by declared keys
 * rather than by comparing values, so a theme's shape (its Figma collections,
 * its stylesheet blocks) doesn't shift when two values happen to coincide.
 *
 * JSON-level only: no colour engine here. The builder clamps and derives on
 * top of what `readBuilderInputs` returns.
 */

import { isGroup, type Group } from "./dtcg.js";
import {
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  canonicalGroups,
  findGroup,
  findMode,
  type Mode,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "./model.js";

/** Colours chosen by hand, per colour scheme: a token's CSS name → a "family.step" reference or a CSS colour. */
export type ColorOverrides = Partial<Record<"light" | "dark", Record<string, string>>>;

/** Every builder input a mode can override, flat, as the builder's store names them. */
export interface BuilderInputs {
  brandMode?: "family" | "custom";
  brandFamily?: string;
  brandHex?: string;
  brandShade?: string;
  neutralMode?: "family" | "custom";
  neutralFamily?: string;
  neutralHex?: string;
  neutralTint?: number;
  /**
   * The contrast model the button label and the other contrast-derived colour
   * roles were resolved under. Absent means WCAG 2.x, which every theme written
   * before the builder offered APCA was resolved under.
   */
  contrastStandard?: "wcag" | "apca";
  headingFamily?: string;
  headingWeights?: Record<string, number>;
  headingFontAvailable?: number[];
  bodyFamily?: string;
  bodyWeights?: Record<string, number>;
  bodyFontAvailable?: number[];
  typeScaleBase?: number;
  typeScaleRatio?: number;
  typeScaleMode?: "system" | "custom";
  headingLineHeight?: number;
  bodyLineHeight?: number;
  lineHeightMode?: "system" | "custom";
  radiusBase?: number;
  spacingBaseUnit?: number;
  // The advanced settings. Absent means the default in `ADVANCED_DEFAULTS`,
  // which is what every theme written before they existed looks like.
  /** Semantic colours picked by hand instead of derived. */
  colorOverrides?: ColorOverrides;
  /** How round buttons, fields, checkboxes and tags are. */
  controlShape?: "square" | "rounded" | "pill";
  /** How tall buttons and fields are, and how wide their padding is. */
  controlSize?: "compact" | "default" | "comfortable";
  /** The corners of menus, popovers and text areas, in px; `auto` goes with the control shape. */
  popupRadius?: "auto" | number;
  /** Every hairline border, in px. */
  borderWidth?: number;
  /** The shadow under raised surfaces, in px. Its colour is the `--color-shadow` override. */
  shadowX?: number;
  shadowY?: number;
  shadowBlur?: number;
}

export type BuilderInputKey = keyof BuilderInputs;

/**
 * The token categories each input feeds. Control heights read the body-large
 * leading and the spacing scale, and the component radius aliases read the
 * radius scale, so the type, spacing and radius inputs reach `component` too.
 */
export const INPUT_CATEGORIES: Record<BuilderInputKey, readonly TokenCategory[]> = {
  brandMode: ["color"],
  brandFamily: ["color"],
  brandHex: ["color"],
  brandShade: ["color"],
  neutralMode: ["color"],
  neutralFamily: ["color"],
  neutralHex: ["color"],
  neutralTint: ["color"],
  contrastStandard: ["color"],
  headingFamily: ["type"],
  headingWeights: ["type"],
  headingFontAvailable: ["type"],
  bodyFamily: ["type"],
  bodyWeights: ["type"],
  bodyFontAvailable: ["type"],
  typeScaleBase: ["type", "component"],
  typeScaleRatio: ["type", "component"],
  typeScaleMode: ["type", "component"],
  headingLineHeight: ["type", "component"],
  bodyLineHeight: ["type", "component"],
  lineHeightMode: ["type", "component"],
  radiusBase: ["border-radius", "component"],
  spacingBaseUnit: ["spacing", "component"],
  colorOverrides: ["color"],
  controlShape: ["component"],
  controlSize: ["component"],
  popupRadius: ["component"],
  borderWidth: ["component"],
  shadowX: ["component"],
  shadowY: ["component"],
  shadowBlur: ["component"],
};

/** The advanced settings, as a theme that doesn't record them has them. */
export const ADVANCED_DEFAULTS = {
  colorOverrides: {} as ColorOverrides,
  controlShape: "rounded",
  controlSize: "default",
  popupRadius: "auto",
  borderWidth: 1,
  shadowX: 0,
  shadowY: 6,
  shadowBlur: 10,
} as const satisfies BuilderInputs;

export type AdvancedInputKey = keyof typeof ADVANCED_DEFAULTS;
export const ADVANCED_INPUT_KEYS = Object.keys(ADVANCED_DEFAULTS) as AdvancedInputKey[];

export const BUILDER_INPUT_KEYS = Object.keys(INPUT_CATEGORIES) as BuilderInputKey[];

export function isBuilderInputKey(key: string): key is BuilderInputKey {
  return key in INPUT_CATEGORIES;
}

/**
 * The groups each token category varies by, in canonical order: the colour
 * group for colours, and any group with a mode that overrides an input the
 * category reads. A group with a mode that comes in only some colour modes
 * joins every category that varies by colour mode (see
 * `restrictingGroupsMissing`). The layout constants never vary.
 */
export function staticDeps(groups: readonly ModeGroup[]): Record<TokenCategory, string[]> {
  const ordered = canonicalGroups(groups);
  const deps = Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c, [] as string[]])) as Record<
    TokenCategory,
    string[]
  >;
  for (const group of ordered) {
    const reached = new Set<TokenCategory>(group.id === COLOR_GROUP_ID ? ["color"] : []);
    for (const mode of group.modes) {
      for (const key of Object.keys(mode.overrides ?? {})) {
        if (isBuilderInputKey(key)) for (const c of INPUT_CATEGORIES[key]) reached.add(c);
      }
    }
    for (const category of TOKEN_CATEGORIES) {
      if (category !== "dimension" && reached.has(category)) deps[category].push(group.id);
    }
  }
  return withRestrictingGroups(ordered, deps);
}

/** The groups with a mode that comes in only some colour modes. */
export function restrictingGroups(groups: readonly ModeGroup[]): ModeGroup[] {
  return groups.filter((g) => g.id !== COLOR_GROUP_ID && g.modes.some((m) => m.colorModes));
}

/**
 * `deps` with every restricting group added to each category that varies by
 * colour mode, in canonical order. A category varying by colour mode but not
 * by the brand that lacks Dark couldn't give that brand its Light in Dark.
 */
export function withRestrictingGroups(
  groups: readonly ModeGroup[],
  deps: Record<TokenCategory, string[]>,
): Record<TokenCategory, string[]> {
  const restricting = restrictingGroups(groups).map((g) => g.id);
  if (!restricting.length) return deps;
  const order = canonicalGroups(groups).map((g) => g.id);
  return Object.fromEntries(
    TOKEN_CATEGORIES.map((c) => {
      const ids = deps[c];
      if (!ids.includes(COLOR_GROUP_ID)) return [c, ids];
      return [c, order.filter((id) => ids.includes(id) || restricting.includes(id))];
    }),
  ) as Record<TokenCategory, string[]>;
}

const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const nums = (v: unknown): number[] | undefined =>
  Array.isArray(v) ? v.filter((w): w is number => num(w) !== undefined) : undefined;

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

/** `{ light: { "--color-…": value } }`, as far as `v` is one; undefined when it holds nothing. */
function readColorOverrides(v: unknown): ColorOverrides | undefined {
  if (!isGroup(v)) return undefined;
  const out: ColorOverrides = {};
  for (const scheme of ["light", "dark"] as const) {
    const group = v[scheme];
    if (!isGroup(group)) continue;
    const entries = Object.entries(group).filter(
      (e): e is [string, string] => e[0].startsWith("--color-") && typeof e[1] === "string",
    );
    if (entries.length) out[scheme] = Object.fromEntries(entries);
  }
  return Object.keys(out).length ? out : undefined;
}

/** The advanced settings a builder extension records. */
export function readAdvancedInputs(ext: Group): Pick<BuilderInputs, AdvancedInputKey> {
  const advanced = isGroup(ext.advanced) ? ext.advanced : {};
  const oneOf = <T extends string>(v: unknown, options: readonly T[]): T | undefined =>
    options.includes(v as T) ? (v as T) : undefined;
  return stripUndefined({
    colorOverrides: readColorOverrides(advanced.colorOverrides),
    controlShape: oneOf(advanced.controlShape, ["square", "rounded", "pill"] as const),
    controlSize: oneOf(advanced.controlSize, ["compact", "default", "comfortable"] as const),
    popupRadius: num(advanced.popupRadius) ?? oneOf(advanced.popupRadius, ["auto"] as const),
    borderWidth: num(advanced.borderWidth),
    shadowX: num(advanced.shadowX),
    shadowY: num(advanced.shadowY),
    shadowBlur: num(advanced.shadowBlur),
  });
}

/**
 * The advanced settings that aren't the default, for a builder extension: a
 * theme that uses none has no `advanced` key, so its file stays as it was.
 */
export function advancedExtension(inputs: BuilderInputs): Group | undefined {
  const changed = ADVANCED_INPUT_KEYS.filter(
    (k) => inputs[k] !== undefined && !same(inputs[k], ADVANCED_DEFAULTS[k]),
  );
  return changed.length ? Object.fromEntries(changed.map((k) => [k, inputs[k]])) : undefined;
}

const WEIGHT_ROLES = ["default", "emphasis", "strong", "heavy"] as const;

/** `type.weight.<role>-*` → `{ default, emphasis, strong, heavy }`, as far as the tree has them. */
function roleWeights(type: unknown, role: "heading" | "body"): Record<string, number> | undefined {
  const weight = isGroup(type) && isGroup(type.weight) ? type.weight : undefined;
  if (!weight) return undefined;
  const out: Record<string, number> = {};
  for (const r of WEIGHT_ROLES) {
    const token = weight[`${role}-${r}`];
    const v = isGroup(token) ? num(token.$value) : undefined;
    if (v !== undefined) out[r] = v;
  }
  return Object.keys(out).length ? out : undefined;
}

function fontFamily(type: unknown, role: "heading" | "body"): string | undefined {
  const font = isGroup(type) && isGroup(type.font) ? type.font : undefined;
  const token = font?.[role];
  return isGroup(token) ? str(token.$value) : undefined;
}

/**
 * The base inputs a theme.json records: the builder's `$extensions` block, with
 * fonts and weights from `type` (the default combination's, when the
 * typography varies by mode). Inputs the file doesn't record are left out.
 */
export function readBaseInputs(ext: Group, defaultType: unknown): BuilderInputs {
  const brand = isGroup(ext.brand) ? ext.brand : {};
  const neutral = isGroup(ext.neutral) ? ext.neutral : {};
  const typeScale = isGroup(ext.typeScale) ? ext.typeScale : {};
  const lineHeight = isGroup(ext.lineHeight) ? ext.lineHeight : {};
  const fonts = isGroup(ext.fonts) ? ext.fonts : {};
  const heading = isGroup(fonts.heading) ? fonts.heading : {};
  const body = isGroup(fonts.body) ? fonts.body : {};
  const oneOf = <T extends string>(v: unknown, options: readonly T[]): T | undefined =>
    options.includes(v as T) ? (v as T) : undefined;

  return stripUndefined<BuilderInputs>({
    brandMode: oneOf(brand.mode, ["family", "custom"] as const),
    brandFamily: str(brand.family),
    brandHex: str(brand.hex),
    brandShade: str(brand.primaryShade),
    neutralMode: oneOf(neutral.mode, ["family", "custom"] as const),
    neutralFamily: str(neutral.family),
    neutralHex: str(neutral.hex),
    neutralTint: num(neutral.tint),
    contrastStandard: oneOf(ext.contrastStandard, ["wcag", "apca"] as const),
    headingFamily: fontFamily(defaultType, "heading") ?? str(heading.family),
    headingWeights: roleWeights(defaultType, "heading"),
    headingFontAvailable: nums(heading.available),
    bodyFamily: fontFamily(defaultType, "body") ?? str(body.family),
    bodyWeights: roleWeights(defaultType, "body"),
    bodyFontAvailable: nums(body.available),
    typeScaleBase: num(typeScale.base),
    typeScaleRatio: num(typeScale.ratio),
    typeScaleMode: oneOf(typeScale.mode, ["system", "custom"] as const),
    headingLineHeight: num(lineHeight.heading),
    bodyLineHeight: num(lineHeight.body),
    lineHeightMode: oneOf(lineHeight.mode, ["system", "custom"] as const),
    radiusBase: isGroup(ext.radius) ? num(ext.radius.base) : undefined,
    spacingBaseUnit: isGroup(ext.spacing) ? num(ext.spacing.baseUnit) : undefined,
    ...readAdvancedInputs(ext),
  });
}

/**
 * Write base inputs back into a builder `$extensions` block, in the shape
 * `buildThemeTokens` writes them. Keys the block has that inputs don't cover
 * (icons, theme name, mode groups) are kept.
 */
export function writeBaseInputs(ext: Group, inputs: BuilderInputs): Group {
  const out: Group = { ...ext };
  const brandCustom = inputs.brandMode === "custom";
  out.brand = stripUndefined(
    brandCustom
      ? { mode: "custom", hex: inputs.brandHex, primaryShade: inputs.brandShade }
      : { mode: "family", family: inputs.brandFamily, primaryShade: inputs.brandShade },
  );
  out.neutral = stripUndefined(
    inputs.neutralMode === "custom"
      ? {
          mode: "custom",
          hex: inputs.neutralHex,
          tint: inputs.neutralTint,
          family: inputs.neutralFamily,
        }
      : { mode: "family", family: inputs.neutralFamily, tint: inputs.neutralTint },
  );
  // WCAG 2.x is what a file without the field means, so only APCA is written:
  // a WCAG theme's extension stays as it was before APCA existed.
  if (inputs.contrastStandard === "apca") out.contrastStandard = "apca";
  else delete out.contrastStandard;
  out.typeScale = stripUndefined({
    base: inputs.typeScaleBase,
    ratio: inputs.typeScaleRatio,
    mode: inputs.typeScaleMode,
  });
  out.lineHeight = stripUndefined({
    heading: inputs.headingLineHeight,
    body: inputs.bodyLineHeight,
    mode: inputs.lineHeightMode,
  });
  out.radius = stripUndefined({ base: inputs.radiusBase });
  out.spacing = stripUndefined({ baseUnit: inputs.spacingBaseUnit });
  const advanced = advancedExtension(inputs);
  if (advanced) out.advanced = advanced;
  else delete out.advanced;
  const fonts: Group = isGroup(ext.fonts) ? { ...ext.fonts } : { provider: "google" };
  const role = (r: "heading" | "body") => {
    const prev = isGroup(fonts[r]) ? (fonts[r] as Group) : {};
    const weights = r === "heading" ? inputs.headingWeights : inputs.bodyWeights;
    return stripUndefined({
      ...prev,
      family: r === "heading" ? inputs.headingFamily : inputs.bodyFamily,
      weights: weights ? normalize(Object.values(weights)) : prev.weights,
      available: r === "heading" ? inputs.headingFontAvailable : inputs.bodyFontAvailable,
    });
  };
  fonts.heading = role("heading");
  fonts.body = role("body");
  out.fonts = fonts;
  return out;
}

const normalize = (weights: number[]): number[] => [...new Set(weights)].sort((a, b) => a - b);

/**
 * The inputs of `next` that differ from `base`, by value. An advanced setting
 * `next` leaves out is its default, so it differs from a base that changed it.
 */
export function diffInputs(next: BuilderInputs, base: BuilderInputs): BuilderInputs {
  const out: Record<string, unknown> = {};
  const defaults: BuilderInputs = ADVANCED_DEFAULTS;
  for (const key of BUILDER_INPUT_KEYS) {
    const value = next[key] ?? defaults[key];
    if (value === undefined) continue;
    if (!same(value, base[key] ?? defaults[key])) out[key] = value;
  }
  return out as BuilderInputs;
}

/**
 * The inputs in force for `selection`: the base, then each selected mode's
 * overrides in canonical order, so a later group's override of the same input
 * wins.
 */
export function effectiveInputs(
  base: BuilderInputs,
  groups: readonly ModeGroup[],
  selection: Selection,
): BuilderInputs {
  const out: Record<string, unknown> = { ...base };
  for (const group of canonicalGroups(groups)) {
    const mode = findMode(group, selection[group.id] ?? group.default);
    for (const [key, value] of Object.entries(mode?.overrides ?? {})) {
      if (isBuilderInputKey(key)) out[key] = value;
    }
  }
  return out as BuilderInputs;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** `mode` with `overrides`, or without the field when there are none. */
function withOverrides(mode: Mode, overrides: Record<string, unknown>): Mode {
  const { overrides: _, ...rest } = mode;
  return Object.keys(overrides).length ? { ...rest, overrides } : rest;
}

/**
 * Re-base a theme's inputs on new defaults: `before` is the groups as they
 * were, `after` the same groups with some defaults moved (and possibly fewer
 * modes).
 *
 * A group's default carries no overrides: it is the base. So a group whose
 * default moved has its new default's overrides moved into the base, and each
 * of its other modes records what it changes from that instead, the old
 * default included.
 *
 * An earlier group's override of an input the new default sets is dropped, as
 * the new default's value used to beat it. For a group folded to one mode that
 * is exact. For a group that keeps other modes it is right wherever the new
 * default applies and an approximation elsewhere.
 *
 * `moved` lists the inputs that changed in the base; empty when none did.
 */
export function rebaseModes(
  base: BuilderInputs,
  before: readonly ModeGroup[],
  after: readonly ModeGroup[],
): { base: BuilderInputs; groups: ModeGroup[]; moved: BuilderInputKey[] } {
  let next = { ...base } as Record<string, unknown>;
  const groups = [...after];
  const moved = new Set<BuilderInputKey>();
  groups.forEach((group, i) => {
    if (group.default === findGroup(before, group.id)?.default) return;
    const target = findMode(group, group.default);
    const own = Object.fromEntries(
      Object.entries(target?.overrides ?? {}).filter(([key]) => isBuilderInputKey(key)),
    );
    if (!Object.keys(own).length) return;
    for (const key of Object.keys(own)) moved.add(key as BuilderInputKey);
    const previous = next;
    next = { ...next, ...own };
    groups[i] = {
      ...group,
      modes: group.modes.map((mode) => {
        const mine = mode.overrides ?? {};
        const overrides: Record<string, unknown> = {};
        for (const key of new Set([...Object.keys(mine), ...Object.keys(own)])) {
          if (!isBuilderInputKey(key)) {
            overrides[key] = mine[key];
            continue;
          }
          const value =
            key in mine
              ? mine[key]
              : (previous[key] ?? (ADVANCED_DEFAULTS as BuilderInputs)[key]);
          if (!same(value, next[key])) overrides[key] = value;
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
                Object.fromEntries(Object.entries(mode.overrides).filter(([key]) => !(key in own))),
              )
            : mode,
        ),
      };
    }
  });
  return { base: next as BuilderInputs, groups, moved: [...moved] };
}
