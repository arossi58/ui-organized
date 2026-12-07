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
  findMode,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "./model.js";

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
};

export const BUILDER_INPUT_KEYS = Object.keys(INPUT_CATEGORIES) as BuilderInputKey[];

export function isBuilderInputKey(key: string): key is BuilderInputKey {
  return key in INPUT_CATEGORIES;
}

/**
 * The groups each token category varies by, in canonical order: the colour
 * group for colours, and any group with a mode that overrides an input the
 * category reads. The layout constants never vary.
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
  return deps;
}

const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const nums = (v: unknown): number[] | undefined =>
  Array.isArray(v) ? v.filter((w): w is number => num(w) !== undefined) : undefined;

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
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

/** The inputs of `next` that differ from `base`, by value. */
export function diffInputs(next: BuilderInputs, base: BuilderInputs): BuilderInputs {
  const out: Record<string, unknown> = {};
  for (const key of BUILDER_INPUT_KEYS) {
    if (next[key] === undefined) continue;
    if (JSON.stringify(next[key]) !== JSON.stringify(base[key])) out[key] = next[key];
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
