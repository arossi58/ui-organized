/**
 * A theme's inputs → everything the builder shows and exports from them.
 *
 * The builder edits **inputs** (a brand family, a spacing unit, a type scale)
 * and derives the rest: ramps, radius and spacing scales. With mode groups the
 * inputs in force depend on the combination (a Globex brand overrides the brand
 * family; a Mobile density the spacing unit), so derivation is a pure function
 * that runs once per combination instead of state the setters maintain.
 *
 * One exception: the type steps. A theme imported from Figma can carry
 * hand-edited sizes and leadings that no base/ratio reproduces, so the base
 * keeps the steps it was given and they are only recomputed for a combination
 * that overrides the type scale or line heights itself.
 */

import {
  generateColorRamp,
  generateNeutralRamp,
  generateSpacingScale,
  getCoreFamily,
  getNeutralRamp,
  calculateTypeScale,
  type ColorRamp,
} from "@ui-organized/utils";
import { typeLeadingTokens, typeSizeTokens } from "@ui-organized/tokens";
import {
  BUILDER_INPUT_KEYS,
  canonicalGroups,
  effectiveInputs,
  findMode,
  type BuilderInputKey,
  type BuilderInputs,
  type ModeGroup,
  type Selection,
} from "@ui-organized/tokens/theme-document";

// ─── Line heights ─────────────────────────────────────────────────────────────

/** Display + heading steps follow the heading line height; body + caption the body one. */
function isHeadingStep(stepName: string): boolean {
  return stepName.startsWith("display") || stepName.startsWith("heading");
}

/**
 * Resolve per-step line-heights (px) for the current mode.
 * - "system": the canonical per-step leadings shipped by the design system.
 * - "custom": each size scaled by its role's uniform multiplier.
 */
export function resolveLeadings(
  sizes: Record<string, number>,
  mode: "system" | "custom",
  headingMultiplier: number,
  bodyMultiplier: number,
): Record<string, number> {
  if (mode === "system") return { ...typeLeadingTokens };
  const out: Record<string, number> = {};
  for (const [step, px] of Object.entries(sizes)) {
    const mult = isHeadingStep(step) ? headingMultiplier : bodyMultiplier;
    out[step] = Math.round(px * mult * 100) / 100;
  }
  return out;
}

// ─── Radius scale ─────────────────────────────────────────────────────────────

/**
 * Fixed multipliers for the radius scale relative to the base unit.
 * At base=4: 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 40, 48 — matches the
 * canonical token values from the design library.
 */
export const RADIUS_MULTIPLIERS: Record<string, number> = {
  "radius-01": 0.5,
  "radius-02": 1,
  "radius-03": 1.5,
  "radius-04": 2,
  "radius-05": 3,
  "radius-06": 4,
  "radius-07": 5,
  "radius-08": 6,
  "radius-09": 7,
  "radius-10": 8,
  "radius-11": 10,
  "radius-12": 12,
};

export function generateRadiusScale(base: number): Record<string, number> {
  const result: Record<string, number> = {};
  for (const [key, mult] of Object.entries(RADIUS_MULTIPLIERS)) {
    result[key] = Math.round(base * mult);
  }
  result["radius-full"] = 99999;
  return result;
}

// ─── Neutral ramp ─────────────────────────────────────────────────────────────

/**
 * Resolve the neutral ramp from the tint inputs.
 *
 * Both modes go through the same generator so a preset and a hand-picked hex
 * behave identically: the preset supplies a hue, the custom color supplies a
 * hue, and `tint` supplies the chroma for either. Every result keeps grey's
 * per-step lightness, so switching neutral re-colors the UI without
 * re-lightening it. The authored tinted ramps sit at about half grey's
 * luminance at step 1400, which is the divergence this avoids.
 */
export function computeNeutralRamp(
  mode: "family" | "custom",
  family: string,
  hex: string,
  tint: number,
): ColorRamp {
  return mode === "custom"
    ? generateNeutralRamp(hex, { strength: tint })
    : getNeutralRamp(family, tint);
}

// ─── Inputs and the derived theme ─────────────────────────────────────────────

/** Every builder input, plus the type steps the base records rather than derives. */
export type ThemeInputs = Required<BuilderInputs> & {
  typeScaleSteps: Record<string, number>;
  leadingSteps: Record<string, number>;
};

/** Inputs and everything derived from them: what the panels, preview and export read. */
export interface DerivedTheme extends ThemeInputs {
  brandRamp: ColorRamp;
  neutralRamp: ColorRamp;
  borderRadius: Record<string, number>;
  spacingScale: Record<string, number>;
}

/** The keys a theme's inputs are stored under, the recorded steps included. */
export const THEME_INPUT_KEYS = [
  ...BUILDER_INPUT_KEYS,
  "typeScaleSteps",
  "leadingSteps",
] as const satisfies ReadonlyArray<keyof ThemeInputs>;

/** The inputs that move the type steps: overriding one recomputes them. */
export const TYPE_STEP_INPUTS: ReadonlySet<BuilderInputKey> = new Set([
  "typeScaleBase",
  "typeScaleRatio",
  "typeScaleMode",
  "headingLineHeight",
  "bodyLineHeight",
  "lineHeightMode",
]);

/** The inputs out of anything that carries them, such as the builder's state. */
export function inputsOf(source: ThemeInputs): ThemeInputs {
  return Object.fromEntries(THEME_INPUT_KEYS.map((k) => [k, source[k]])) as ThemeInputs;
}

/** Sizes and leadings for a type scale, the way the type setters compute them. */
export function typeSteps(
  inputs: ThemeInputs,
): Pick<ThemeInputs, "typeScaleSteps" | "leadingSteps"> {
  const sizes =
    inputs.typeScaleMode === "custom"
      ? calculateTypeScale(inputs.typeScaleBase, inputs.typeScaleRatio)
      : { ...typeSizeTokens };
  return {
    typeScaleSteps: sizes,
    leadingSteps: resolveLeadings(
      sizes,
      inputs.lineHeightMode,
      inputs.headingLineHeight,
      inputs.bodyLineHeight,
    ),
  };
}

/**
 * Derived values by the inputs they come from. Every edit derives the whole
 * theme again, and the preview memoizes on identity, so a spacing drag must
 * hand back the same brand ramp object it had. A few entries cover the base,
 * the edit scope and the previewed combination.
 */
const derivedCache = new Map<string, unknown>();
function cached<T>(key: string, compute: () => T): T {
  if (derivedCache.has(key)) {
    const hit = derivedCache.get(key) as T;
    derivedCache.delete(key);
    derivedCache.set(key, hit);
    return hit;
  }
  const value = compute();
  derivedCache.set(key, value);
  if (derivedCache.size > 48) derivedCache.delete(derivedCache.keys().next().value!);
  return value;
}

/** Everything a theme's inputs produce. Pure: the same inputs always derive the same theme. */
export function deriveTheme(inputs: ThemeInputs): DerivedTheme {
  const { brandMode, brandHex, brandFamily, neutralMode, neutralFamily, neutralHex, neutralTint } =
    inputs;
  return {
    ...inputs,
    brandRamp:
      brandMode === "custom"
        ? cached(`brand:${brandHex}`, () => generateColorRamp(brandHex))
        : cached(`family:${brandFamily}`, () => getCoreFamily(brandFamily)),
    neutralRamp: cached(
      neutralMode === "custom"
        ? `neutral:custom:${neutralHex}:${neutralTint}`
        : `neutral:${neutralFamily}:${neutralTint}`,
      () => computeNeutralRamp(neutralMode, neutralFamily, neutralHex, neutralTint),
    ),
    borderRadius: cached(`radius:${inputs.radiusBase}`, () =>
      generateRadiusScale(inputs.radiusBase),
    ),
    spacingScale: cached(`spacing:${inputs.spacingBaseUnit}`, () =>
      generateSpacingScale(inputs.spacingBaseUnit),
    ),
  };
}

/**
 * The inputs in force for `selection`: the base with each selected mode's
 * overrides, the type steps recomputed if any of them moves the type scale.
 * `overridden` lists the inputs the modes changed.
 */
export function scopeInputs(
  base: ThemeInputs,
  groups: readonly ModeGroup[],
  selection: Selection,
): { inputs: ThemeInputs; overridden: BuilderInputKey[] } {
  const overridden = new Set<BuilderInputKey>();
  for (const group of canonicalGroups(groups)) {
    const mode = findMode(group, selection[group.id] ?? group.default);
    for (const key of Object.keys(mode?.overrides ?? {})) {
      if ((BUILDER_INPUT_KEYS as readonly string[]).includes(key))
        overridden.add(key as BuilderInputKey);
    }
  }
  if (!overridden.size) return { inputs: base, overridden: [] };
  const inputs = { ...base, ...effectiveInputs(base, groups, selection) } as ThemeInputs;
  const retype = [...overridden].some((k) => TYPE_STEP_INPUTS.has(k));
  return {
    inputs: retype ? { ...inputs, ...typeSteps(inputs) } : inputs,
    overridden: [...overridden],
  };
}
