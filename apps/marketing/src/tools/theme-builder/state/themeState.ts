import { create } from "zustand";
import {
  generateColorRamp,
  generateNeutralRamp,
  getNeutralRamp,
  DEFAULT_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  parseToOklch,
  getCoreFamily,
  calculateTypeScale,
  generateSpacingScale,
  type ColorRamp,
} from "@ui-organized/utils";
import {
  typeSizeTokens,
  typeLeadingTokens,
  typeFontTokens,
  typeWeightTokens,
} from "@ui-organized/tokens";
import { pickAccessibleShade } from "../utils/accessibleShades";
import { buildThemeTokens } from "../utils/buildConfig";
import { diffThemeTokens, type ReplacedValue } from "../utils/themeDiff";

/**
 * Starting line-height multiplier for the slider once the user switches the
 * line height off the design-system default and into a uniform custom value.
 * The default state itself uses the per-step canonical leadings (see
 * `typeLeadingTokens`), which a single multiplier can't reproduce.
 */
export const DEFAULT_LINE_HEIGHT = 1.5;

// ─── Default values ───────────────────────────────────────────────────────────
// Typography defaults are sourced from `@ui-organized/tokens` (the canonical
// DTCG token JSON the design system ships), so the builder opens 1:1 with the
// shipped type scale and auto-syncs when those tokens change. The parametric
// base/ratio/line-height controls only take effect once the user edits them,
// flipping that aspect from "system" to "custom".

const DEFAULT_BRAND_FAMILY = "mars";
const DEFAULT_BRAND_HEX = "#bc4900"; // mars.1400
const DEFAULT_NEUTRAL = "grey";
/** Starting point for the custom neutral picker — a mid grey, i.e. no tint yet. */
const DEFAULT_NEUTRAL_HEX = "#808080";
/** Ramp step that stands in for a neutral family in the color input and swatch. */
const NEUTRAL_HEX_STEP = "1000";
const DEFAULT_HEADING_FAMILY = typeFontTokens.heading;
const DEFAULT_BODY_FAMILY = typeFontTokens.body;
/** Base/ratio the size slider jumps to when the user first customizes the scale. */
const DEFAULT_TYPE_BASE = 16;
const DEFAULT_TYPE_RATIO = 1.25;
const DEFAULT_SPACING_BASE = 4;
/** The spacing unit's floor: below 4px the scale's smallest steps collapse to
 *  sub-pixel gaps that read as touching. Enforced on every way in — the
 *  slider, the setter, and an imported theme. */
export const MIN_SPACING_BASE = 4;
const DEFAULT_RADIUS_BASE = 4;

const DEFAULT_HEADING_WEIGHTS = { ...typeWeightTokens.heading };
const DEFAULT_BODY_WEIGHTS = { ...typeWeightTokens.body };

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

export type IconLibrary = "lucide" | "tabler" | "heroicons";
export type IconStyle = "outline" | "solid";

export interface IconsConfig {
  library: IconLibrary;
  style: IconStyle;
  strokeAdjustment: boolean;
  /** Reference size in px — stroke is unchanged at this size. Default 24. */
  baseSize: number;
  /** Stroke width at the reference size. Default 2 (Lucide/Tabler native). */
  baseStroke: number;
}

/** The builder sidebar's sections, switched by its segmented control. */
export type ActivePanel = "color" | "typography" | "sizing" | "icons" | "export";

/**
 * A page of the example app the preview always shows. Settings is one entry in
 * the app's sidebar with a sub-page per id.
 */
export type ExampleId =
  | "overview"
  | "orders"
  | "inbox"
  | "schedule"
  | "store"
  | "landing"
  | "blog"
  | "docs"
  | "style-guide"
  | "settings-profile"
  | "settings-workspace"
  | "settings-security"
  | "settings-billing"
  | "settings-notifications";

/** A section of the example app's Style guide page that the sidebar can jump to. */
export type StyleGuideSection = "color" | "type" | "spacing" | "radius" | "icons";

/** What the exported stylesheet renders as before any `data-theme` is set. */
export type ExportDefaultMode = "light" | "dark" | "system";

// ─── State shape ──────────────────────────────────────────────────────────────

export interface BuilderState {
  // Color
  /** "family" = brand is a named core family; "custom" = generated from brandHex. */
  brandMode: "family" | "custom";
  /** Selected core family name when brandMode === "family". */
  brandFamily: string;
  brandHex: string;
  brandRamp: ColorRamp;
  /** Which step of the brand ramp is the primary interactive color. Default "1400". */
  brandShade: string;
  /** "family" = neutral hue from a named core family; "custom" = from neutralHex. */
  neutralMode: "family" | "custom";
  /** Selected neutral core family name when neutralMode === "family". */
  neutralFamily: string;
  /** Custom tint color when neutralMode === "custom". */
  neutralHex: string;
  /** Peak chroma of the neutral ramp. 0 = untinted grey. */
  neutralTint: number;
  neutralRamp: ColorRamp;

  // Typography
  headingFamily: string;
  headingWeights: Record<string, number>;
  bodyFamily: string;
  bodyWeights: Record<string, number>;
  /**
   * Weights each chosen family actually ships, from the Google Fonts variant
   * list (italics dropped, `"regular"` → 400).
   *
   * Held in state rather than looked up at export time because the export is a
   * pure function of state, while the variant list arrives from an async fetch.
   * It is also what tells the picker that e.g. Anton ships only 400, so the
   * other three weight roles will be synthesised by the browser.
   */
  headingFontAvailable: number[];
  bodyFontAvailable: number[];
  typeScaleBase: number;
  typeScaleRatio: number;
  typeScaleSteps: Record<string, number>;
  /** "system" = canonical design-system sizes; "custom" = generated from base/ratio. */
  typeScaleMode: "system" | "custom";
  /** Line-height multiplier for display + heading steps (used in custom mode). */
  headingLineHeight: number;
  /** Line-height multiplier for body + caption steps (used in custom mode). */
  bodyLineHeight: number;
  /** "system" = canonical per-step leadings; "custom" = uniform multipliers. */
  lineHeightMode: "system" | "custom";
  /** Resolved per-step line-heights (px) — the single source the preview/export read. */
  leadingSteps: Record<string, number>;

  // Border radius
  radiusBase: number;
  borderRadius: Record<string, number>;

  // Spacing
  spacingBaseUnit: number;
  spacingScale: Record<string, number>;

  // Icons
  icons: IconsConfig;

  // Export
  /**
   * Which mode the exported stylesheet puts on bare `:root` — i.e. what a page
   * renders as before any `data-theme` attribute is set.
   *
   * `"system"` follows `prefers-color-scheme`. This is an export concern, not a
   * preview one: the preview always renders `previewMode`.
   */
  exportDefaultMode: ExportDefaultMode;

  // UI state
  activePanel: ActivePanel;
  themeName: string;
  previewMode: "light" | "dark";
  /** The example app's current page. */
  activeExample: ExampleId;
  /**
   * A request from the sidebar to show one Style guide section. The nonce makes
   * a second click on the same link scroll again after the reader has moved on.
   */
  styleGuideFocus: { section: StyleGuideSection; nonce: number } | null;

  // Actions
  setBrandFamily: (name: string) => void;
  setBrandColor: (hex: string) => void;
  setBrandShade: (shade: string) => void;
  setNeutralFamily: (name: string) => void;
  setNeutralColor: (hex: string) => void;
  setNeutralTint: (strength: number) => void;
  /** `available` is the family's real weight list; omit to leave it unchanged. */
  setHeadingFont: (family: string, weights: Record<string, number>, available?: number[]) => void;
  setBodyFont: (family: string, weights: Record<string, number>, available?: number[]) => void;
  setTypeScale: (base: number, ratio: number) => void;
  setHeadingLineHeight: (scale: number) => void;
  setBodyLineHeight: (scale: number) => void;
  /** Restore the canonical design-system sizes (mode → "system"). */
  resetTypeScale: () => void;
  /** Restore the canonical design-system line-heights (mode → "system"). */
  resetLineHeight: () => void;
  setRadiusBase: (base: number) => void;
  setSpacingBase: (base: number) => void;
  setIcons: (config: Partial<IconsConfig>) => void;
  setActivePanel: (panel: ActivePanel) => void;
  setThemeName: (name: string) => void;
  setExportDefaultMode: (mode: ExportDefaultMode) => void;
  setPreviewMode: (mode: "light" | "dark") => void;
  setActiveExample: (id: ExampleId) => void;
  /** Open the Style guide page and scroll to one of its sections. */
  showStyleGuide: (section: StyleGuideSection) => void;
  /**
   * Reconstruct the full editor state from an exported theme.json (round-trip
   * import). Returns the file's color, spacing, radius, component and dimension
   * values the builder re-derived differently, which is every per-variable edit
   * made outside it (see `utils/themeDiff.ts`). Empty for the builder's own
   * unmodified export.
   */
  loadFromThemeJson: (theme: unknown) => ReplacedValue[];
}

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
/**
 * Floor the tint for a selection that is meant to show one.
 *
 * The strength control bottoms out at {@link MIN_NEUTRAL_TINT}; below that the
 * hue is in the numbers but not on the screen. Picking a tinted family or color
 * while the stored strength sits under that floor would otherwise produce a
 * selection that looks untinted, so raise it. `grey` is unaffected — it is
 * achromatic whatever the strength says.
 */
function tintForTinted(tint: number): number {
  return Math.max(tint, MIN_NEUTRAL_TINT);
}

function computeNeutralRamp(
  mode: "family" | "custom",
  family: string,
  hex: string,
  tint: number,
): ColorRamp {
  return mode === "custom"
    ? generateNeutralRamp(hex, { strength: tint })
    : getNeutralRamp(family, tint);
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBuilderStore = create<BuilderState>((set, get) => ({
  // Color
  brandMode: "family",
  brandFamily: DEFAULT_BRAND_FAMILY,
  brandHex: DEFAULT_BRAND_HEX,
  brandRamp: getCoreFamily(DEFAULT_BRAND_FAMILY),
  brandShade: "1400",
  neutralMode: "family",
  neutralFamily: DEFAULT_NEUTRAL,
  neutralHex: DEFAULT_NEUTRAL_HEX,
  neutralTint: DEFAULT_NEUTRAL_TINT,
  // `grey` is achromatic, so the default theme is byte-identical to an untinted one.
  neutralRamp: getCoreFamily(DEFAULT_NEUTRAL),

  // Typography — defaults mirror the shipped design-system tokens 1:1.
  headingFamily: DEFAULT_HEADING_FAMILY,
  headingWeights: { ...DEFAULT_HEADING_WEIGHTS },
  bodyFamily: DEFAULT_BODY_FAMILY,
  bodyWeights: { ...DEFAULT_BODY_WEIGHTS },
  // Seeded with the declared weights so an export made before the font list
  // loads still asks for exactly what the theme declares — never for weights the
  // theme doesn't use. The picker replaces these with the family's real list.
  headingFontAvailable: Object.values(DEFAULT_HEADING_WEIGHTS),
  bodyFontAvailable: Object.values(DEFAULT_BODY_WEIGHTS),
  typeScaleBase: DEFAULT_TYPE_BASE,
  typeScaleRatio: DEFAULT_TYPE_RATIO,
  typeScaleSteps: { ...typeSizeTokens },
  typeScaleMode: "system",
  headingLineHeight: DEFAULT_LINE_HEIGHT,
  bodyLineHeight: DEFAULT_LINE_HEIGHT,
  lineHeightMode: "system",
  leadingSteps: { ...typeLeadingTokens },

  // Border radius
  radiusBase: DEFAULT_RADIUS_BASE,
  borderRadius: generateRadiusScale(DEFAULT_RADIUS_BASE),

  // Spacing
  spacingBaseUnit: DEFAULT_SPACING_BASE,
  spacingScale: generateSpacingScale(DEFAULT_SPACING_BASE),

  // Icons
  icons: {
    library: "lucide",
    style: "outline",
    // On, as the site's own previews and the Get Started snippets have it:
    // small icons get a heavier line and large ones a lighter one, so every
    // size reads at the same weight.
    strokeAdjustment: true,
    baseSize: 24,
    baseStroke: 2,
  },

  // Export
  // Light, because that is what most apps default to — and because a dark `:root`
  // makes a light app paint one dark frame before its theme script runs.
  exportDefaultMode: "light" as ExportDefaultMode,

  // UI state
  activePanel: "color",
  themeName: "My Theme",
  previewMode: "light" as "light" | "dark", // matches the site's default theme (light)
  activeExample: "overview" as ExampleId,
  styleGuideFocus: null,

  // Actions
  setBrandFamily: (name: string) =>
    set((state) => {
      const ramp = getCoreFamily(name);
      return {
        brandMode: "family",
        brandFamily: name,
        brandRamp: ramp,
        brandHex: ramp["1400"]?.hex ?? DEFAULT_BRAND_HEX,
        // Keep the chosen primary accessible for the new ramp (snap if it isn't).
        brandShade: pickAccessibleShade(ramp, state.brandShade, state.neutralRamp),
      };
    }),

  setBrandColor: (hex: string) =>
    set((state) => {
      const ramp = generateColorRamp(hex);
      return {
        brandMode: "custom",
        brandHex: hex,
        brandRamp: ramp,
        // A custom hue may push the current shade out of the accessible band —
        // snap to the nearest shade whose button label still reads.
        brandShade: pickAccessibleShade(ramp, state.brandShade, state.neutralRamp),
      };
    }),

  setBrandShade: (shade: string) => set(() => ({ brandShade: shade })),

  setNeutralFamily: (name: string) =>
    set((state) => {
      const tint = name === "grey" ? state.neutralTint : tintForTinted(state.neutralTint);
      const ramp = computeNeutralRamp("family", name, state.neutralHex, tint);
      return {
        neutralMode: "family",
        neutralFamily: name,
        neutralTint: tint,
        // Carry the picked family into the custom color too, the way
        // setBrandFamily does — so the color input shows what is on screen and
        // nudging it continues from here rather than jumping somewhere unrelated.
        neutralHex: ramp[NEUTRAL_HEX_STEP]?.hex ?? state.neutralHex,
        neutralRamp: ramp,
      };
    }),

  setNeutralColor: (hex: string) =>
    set((state) => {
      const tint = tintForTinted(state.neutralTint);
      return {
        neutralMode: "custom",
        neutralHex: hex,
        neutralTint: tint,
        neutralRamp: computeNeutralRamp("custom", state.neutralFamily, hex, tint),
      };
    }),

  setNeutralTint: (strength: number) =>
    set((state) => ({
      neutralTint: strength,
      neutralRamp: computeNeutralRamp(
        state.neutralMode,
        state.neutralFamily,
        state.neutralHex,
        strength,
      ),
    })),

  setHeadingFont: (family, weights, available) =>
    set((state) => ({
      headingFamily: family,
      headingWeights: weights,
      headingFontAvailable: available ?? state.headingFontAvailable,
    })),

  setBodyFont: (family, weights, available) =>
    set((state) => ({
      bodyFamily: family,
      bodyWeights: weights,
      bodyFontAvailable: available ?? state.bodyFontAvailable,
    })),

  setTypeScale: (base, ratio) =>
    set((state) => {
      const sizes = calculateTypeScale(base, ratio);
      return {
        typeScaleBase: base,
        typeScaleRatio: ratio,
        typeScaleMode: "custom",
        typeScaleSteps: sizes,
        // System leadings are fixed px (independent of size); custom leadings
        // track the new sizes via the active multipliers.
        leadingSteps: resolveLeadings(
          sizes,
          state.lineHeightMode,
          state.headingLineHeight,
          state.bodyLineHeight,
        ),
      };
    }),

  setHeadingLineHeight: (scale) =>
    set((state) => ({
      headingLineHeight: scale,
      lineHeightMode: "custom",
      leadingSteps: resolveLeadings(state.typeScaleSteps, "custom", scale, state.bodyLineHeight),
    })),

  setBodyLineHeight: (scale) =>
    set((state) => ({
      bodyLineHeight: scale,
      lineHeightMode: "custom",
      leadingSteps: resolveLeadings(state.typeScaleSteps, "custom", state.headingLineHeight, scale),
    })),


  resetTypeScale: () =>
    set((state) => {
      const sizes = { ...typeSizeTokens };
      return {
        typeScaleMode: "system",
        typeScaleBase: DEFAULT_TYPE_BASE,
        typeScaleRatio: DEFAULT_TYPE_RATIO,
        typeScaleSteps: sizes,
        leadingSteps: resolveLeadings(
          sizes,
          state.lineHeightMode,
          state.headingLineHeight,
          state.bodyLineHeight,
        ),
      };
    }),

  resetLineHeight: () =>
    set((state) => ({
      lineHeightMode: "system",
      headingLineHeight: DEFAULT_LINE_HEIGHT,
      bodyLineHeight: DEFAULT_LINE_HEIGHT,
      leadingSteps: resolveLeadings(
        state.typeScaleSteps,
        "system",
        DEFAULT_LINE_HEIGHT,
        DEFAULT_LINE_HEIGHT,
      ),
    })),

  setRadiusBase: (base) =>
    set(() => ({
      radiusBase: base,
      borderRadius: generateRadiusScale(base),
    })),

  setSpacingBase: (base) =>
    set(() => ({
      spacingBaseUnit: Math.max(MIN_SPACING_BASE, base),
      spacingScale: generateSpacingScale(Math.max(MIN_SPACING_BASE, base)),
    })),

  setIcons: (config) => set((state) => ({ icons: { ...state.icons, ...config } })),

  setActivePanel: (panel) => set(() => ({ activePanel: panel })),

  setThemeName: (name) => set(() => ({ themeName: name })),

  setExportDefaultMode: (mode) => set(() => ({ exportDefaultMode: mode })),
  setPreviewMode: (mode) => set(() => ({ previewMode: mode })),


  setActiveExample: (id) => set(() => ({ activeExample: id })),
  showStyleGuide: (section) =>
    set((state) => ({
      activeExample: "style-guide",
      styleGuideFocus: { section, nonce: (state.styleGuideFocus?.nonce ?? 0) + 1 },
    })),

  loadFromThemeJson: (theme) => {
    set((state) => buildStateFromTheme(theme, state));
    return diffThemeTokens(theme, buildThemeTokens(get()));
  },
}));

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Parse a dimension value (`"16px"` or a number) to a number, with a fallback. */
function pxToNum(value: unknown, fallback: number): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : fallback;
  if (typeof value === "string") {
    const n = parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

/**
 * Read a DTCG dimension tree (`{ step: { $value: "20px" } }`) into `{ step: px }`,
 * keyed by the canonical step set. Missing steps fall back to `fallback[step]`.
 */
function readPxTree(tree: unknown, fallback: Record<string, number>): Record<string, number> {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const t = (tree ?? {}) as any;
  const out: Record<string, number> = {};
  for (const step of Object.keys(fallback)) {
    out[step] = pxToNum(t[step]?.$value, fallback[step]);
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return out;
}

/** Deep value-equality over the canonical step keys of `b`. */
function stepsEqual(a: Record<string, number>, b: Record<string, number>): boolean {
  return Object.keys(b).every((k) => a[k] === b[k]);
}

/**
 * Reconstruct the full builder state from an exported `theme.json` (the reverse
 * of `buildThemeTokens`). Parametric inputs (brand mode/family, type-scale
 * base/ratio, line-height, radius/spacing base, icons) come from
 * `$extensions["com.ui-organized.theme-builder"]`; fonts and weights come from
 * the `type` token tree; resolved scales are regenerated with the same
 * algorithms the editor uses. Anything missing falls back to the current state,
 * so a hand-built Figma theme (no metadata) still imports best-effort.
 */
function buildStateFromTheme(theme: unknown, state: BuilderState): Partial<BuilderState> {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const t = (theme ?? {}) as any;
  const ext = t.$extensions?.["com.ui-organized.theme-builder"] ?? {};

  // Brand — family preset or custom hex.
  let brand: Partial<BuilderState> = {};
  if (ext.brand?.mode === "custom" && typeof ext.brand.hex === "string") {
    brand = {
      brandMode: "custom",
      brandHex: ext.brand.hex,
      brandRamp: generateColorRamp(ext.brand.hex),
    };
  } else if (typeof ext.brand?.family === "string") {
    const ramp = getCoreFamily(ext.brand.family);
    brand = {
      brandMode: "family",
      brandFamily: ext.brand.family,
      brandRamp: ramp,
      brandHex: ramp["1400"]?.hex ?? state.brandHex,
    };
  }
  // Clamp the imported primary to the accessible band for the resolved ramp.
  const brandRamp = brand.brandRamp ?? state.brandRamp;
  const brandShade: string = pickAccessibleShade(
    brandRamp,
    ext.brand?.primaryShade ?? state.brandShade,
  );

  // Neutral — family preset or custom tint hex, plus the tint strength. A
  // theme.json written before tinting existed carries only `neutral.family`, so
  // it loads as an untinted family at the default strength.
  const neutralMode: "family" | "custom" = ext.neutral?.mode === "custom" ? "custom" : "family";
  const neutralFamily: string = ext.neutral?.family ?? state.neutralFamily;
  const storedTint: number =
    typeof ext.neutral?.tint === "number" ? ext.neutral.tint : state.neutralTint;
  const neutralTint: number =
    neutralMode === "custom" || neutralFamily !== "grey" ? tintForTinted(storedTint) : storedTint;
  const importedHex: string =
    typeof ext.neutral?.hex === "string" ? ext.neutral.hex : state.neutralHex;
  const neutralRamp = computeNeutralRamp(neutralMode, neutralFamily, importedHex, neutralTint);
  // In family mode the hex mirrors the resolved ramp, as setNeutralFamily does,
  // so the color input never shows a value unrelated to what is on screen.
  const neutralHex: string =
    neutralMode === "custom" ? importedHex : (neutralRamp[NEUTRAL_HEX_STEP]?.hex ?? importedHex);

  // Type scale. Prefer the resolved `type.size` tree (authoritative, and present
  // even for hand-built Figma themes); fall back to the canonical tokens. The
  // base/ratio are slider positions for custom mode. Mode comes from metadata,
  // else is inferred from whether the sizes still match the design system.
  const typeScaleBase: number = ext.typeScale?.base ?? state.typeScaleBase;
  const typeScaleRatio: number = ext.typeScale?.ratio ?? state.typeScaleRatio;
  const typeScaleSteps = readPxTree(t.type?.size, typeSizeTokens);
  const typeScaleMode: "system" | "custom" =
    ext.typeScale?.mode === "custom" || ext.typeScale?.mode === "system"
      ? ext.typeScale.mode
      : stepsEqual(typeScaleSteps, typeSizeTokens)
        ? "system"
        : "custom";

  // Fonts + weights from the token tree.
  const weight = t.type?.weight ?? {};
  const wv = (key: string, fb: number): number =>
    typeof weight[key]?.$value === "number" ? weight[key].$value : fb;
  const headingFamily: string = t.type?.font?.heading?.$value ?? state.headingFamily;
  const bodyFamily: string = t.type?.font?.body?.$value ?? state.bodyFamily;
  const headingWeights = {
    default: wv("heading-default", state.headingWeights.default ?? 400),
    emphasis: wv("heading-emphasis", state.headingWeights.emphasis ?? 500),
    strong: wv("heading-strong", state.headingWeights.strong ?? 600),
    heavy: wv("heading-heavy", state.headingWeights.heavy ?? 700),
  };
  const bodyWeights = {
    default: wv("body-default", state.bodyWeights.default ?? 400),
    emphasis: wv("body-emphasis", state.bodyWeights.emphasis ?? 500),
    strong: wv("body-strong", state.bodyWeights.strong ?? 600),
    heavy: wv("body-heavy", state.bodyWeights.heavy ?? 700),
  };

  // Which weights each family ships. Only ever recorded in `$extensions`, so a
  // theme.json written before this existed — or one hand-built in Figma — has no
  // `fonts` key at all. Falling back to the declared weights keeps the export
  // honest in that case: it asks for exactly what the theme uses, never more.
  const availableFor = (role: "heading" | "body", declared: Record<string, number>): number[] => {
    const listed: unknown = ext.fonts?.[role]?.available;
    const numeric = Array.isArray(listed)
      ? listed.filter((w): w is number => typeof w === "number" && Number.isFinite(w))
      : [];
    return numeric.length > 0 ? numeric : Object.values(declared);
  };
  const headingFontAvailable = availableFor("heading", headingWeights);
  const bodyFontAvailable = availableFor("body", bodyWeights);

  // Line-heights. Read the resolved `type.leading` tree (authoritative), with
  // the multipliers kept as slider positions for custom mode. Mode from metadata,
  // else inferred from whether the leadings still match the design system.
  const headingLineHeight: number = ext.lineHeight?.heading ?? state.headingLineHeight;
  const bodyLineHeight: number = ext.lineHeight?.body ?? state.bodyLineHeight;
  const leadingSteps = readPxTree(t.type?.leading, typeLeadingTokens);
  const lineHeightMode: "system" | "custom" =
    ext.lineHeight?.mode === "custom" || ext.lineHeight?.mode === "system"
      ? ext.lineHeight.mode
      : stepsEqual(leadingSteps, typeLeadingTokens)
        ? "system"
        : "custom";

  // Radius / spacing base — prefer metadata, else recover the ×1 step from the tree.
  const radiusBase: number =
    ext.radius?.base ?? pxToNum(t["border-radius"]?.["02"]?.$value, state.radiusBase);
  const spacingBaseUnit: number = Math.max(
    MIN_SPACING_BASE,
    ext.spacing?.baseUnit ?? pxToNum(t.spacing?.["space-01"]?.$value, state.spacingBaseUnit),
  );

  // Icons (drop the export-only `package` field).
  const ic = ext.icons ?? {};
  const icons: IconsConfig = {
    library: ic.library ?? state.icons.library,
    style: ic.style ?? state.icons.style,
    strokeAdjustment:
      typeof ic.strokeAdjustment === "boolean" ? ic.strokeAdjustment : state.icons.strokeAdjustment,
    baseSize: ic.baseSize ?? state.icons.baseSize,
    baseStroke: ic.baseStroke ?? state.icons.baseStroke,
  };

  const themeName: string = ext.themeName ?? state.themeName;

  // Export default mode. A hand-built Figma theme carries no metadata, so fall
  // back to the current setting rather than silently re-flipping the default.
  const exportDefaultMode: ExportDefaultMode =
    ext.exportDefaultMode === "light" ||
    ext.exportDefaultMode === "dark" ||
    ext.exportDefaultMode === "system"
      ? ext.exportDefaultMode
      : state.exportDefaultMode;
  /* eslint-enable @typescript-eslint/no-explicit-any */

  return {
    ...brand,
    brandShade,
    neutralMode,
    neutralFamily,
    neutralHex,
    neutralTint,
    neutralRamp,
    typeScaleBase,
    typeScaleRatio,
    typeScaleSteps,
    typeScaleMode,
    headingFamily,
    bodyFamily,
    headingWeights,
    bodyWeights,
    headingFontAvailable,
    bodyFontAvailable,
    headingLineHeight,
    bodyLineHeight,
    lineHeightMode,
    leadingSteps,
    radiusBase,
    borderRadius: generateRadiusScale(radiusBase),
    spacingBaseUnit,
    spacingScale: generateSpacingScale(spacingBaseUnit),
    icons,
    themeName,
    exportDefaultMode,
  };
}

/** Convert a hex color to an oklch() CSS string via @ui-organized/utils */
export function hexToOklchString(hex: string): string {
  try {
    const { l, c, h } = parseToOklch(hex);
    return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
  } catch {
    return "oklch(0 0 0)";
  }
}
