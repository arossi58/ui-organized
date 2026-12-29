import { create } from "zustand";
import {
  generateColorRamp,
  DEFAULT_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  parseToOklch,
  getCoreFamily,
  calculateTypeScale,
  generateSpacingScale,
  type ColorRamp,
  type ContrastStandard,
} from "@ui-organized/utils";
import {
  typeSizeTokens,
  typeLeadingTokens,
  typeFontTokens,
  typeWeightTokens,
} from "@ui-organized/tokens";
import {
  ADVANCED_DEFAULTS,
  BUILDER_INPUT_KEYS,
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  canonicalGroups,
  colorModeForScheme,
  defaultSelection,
  diffInputs,
  findGroup,
  findMode,
  implicitV1Groups,
  nestingPath,
  readAdvancedInputs,
  readBaseInputs,
  readBuilderInputs,
  readDocumentModes,
  readThemeDocument,
  rebaseModes,
  resolveSelection,
  subtreeAt,
  withColorDefault,
  type BuilderInputKey,
  type BuilderInputs,
  type ColorOverrides,
  type Mode,
  type ModeGroup,
  type ModeGroupKind,
  type Selection,
} from "@ui-organized/tokens/theme-document";
import { pickAccessibleShade } from "../utils/accessibleShades";
import { buildThemeTokens, isLightDark } from "../utils/buildConfig";
import { diffThemeTokens, editedColors, type ReplacedValue } from "../utils/themeDiff";
import type { ShapeInputs } from "../utils/semanticMapping";
import type { ThemePreset } from "./presets";
import { editScopeFor } from "./themes";
import {
  brandColorModes,
  brandGroup,
  normalizeModes,
  withBrandColors,
  withColorMedia,
  type BrandColors,
} from "./colorModes";
import {
  THEME_INPUT_KEYS,
  TYPE_STEP_INPUTS,
  computeNeutralRamp,
  deriveTheme,
  generateRadiusScale,
  inputsOf,
  resolveLeadings,
  scopeInputs,
  typeSteps,
  type DerivedTheme,
  type ThemeInputs,
} from "./deriveTheme";

export { RADIUS_MULTIPLIERS, generateRadiusScale, resolveLeadings } from "./deriveTheme";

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
export type ActivePanel = "color" | "typography" | "sizing" | "icons" | "modes" | "export";

/**
 * A page of the example app the preview always shows. Settings is one entry in
 * the app's sidebar with a sub-page per id.
 */
export type ExampleId =
  | "overview"
  | "analytics"
  | "reports"
  | "orders"
  | "inbox"
  | "schedule"
  | "projects"
  | "store"
  | "landing"
  | "about"
  | "contact"
  | "get-started"
  | "blog"
  | "work"
  | "events"
  | "careers"
  | "changelog"
  | "links"
  | "status"
  | "sign-in"
  | "docs"
  | "not-found"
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

/** One mode of one group: what the panels edit when they aren't editing the base. */
export interface EditScope {
  group: string;
  mode: string;
}

/** The kinds of group a preset adds; the colour group is always there. */
export type ModeGroupPreset = "brand" | "density" | "custom";

/** A mode to add: a colour mode needs its scheme, and may ask for high contrast. */
export interface NewMode {
  name?: string;
  scheme?: "light" | "dark";
  contrast?: "standard" | "high";
  media?: string;
}

/** The theme the preview shows: one combination of modes, derived. */
export interface PreviewTheme extends DerivedTheme {
  scheme: "light" | "dark";
  contrast: "standard" | "high";
}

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
  /**
   * Which contrast model judges the primary shade and the roles the resolver
   * derives from it (button label, fill states, link, outline fills). WCAG 2.x
   * is the default because it is the one accessibility law cites.
   */
  contrastStandard: ContrastStandard;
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

  // Advanced
  /** Semantic colors picked by hand, per color scheme. */
  colorOverrides: ColorOverrides;
  controlShape: ShapeInputs["controlShape"];
  controlSize: ShapeInputs["controlSize"];
  popupRadius: ShapeInputs["popupRadius"];
  borderWidth: number;
  shadowX: number;
  shadowY: number;
  shadowBlur: number;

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
  /** The pre-made theme last started from, whose name the theme may still carry. */
  presetName: string | null;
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
  /** Switch the contrast standard, snapping the primary into its accessible band. */
  setContrastStandard: (standard: ContrastStandard) => void;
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
  /**
   * Set a semantic color by hand for one scheme, as a "family.step" reference
   * or a CSS color, or hand it back to the resolver with `null`.
   */
  setColorOverride: (scheme: "light" | "dark", token: string, value: string | null) => void;
  /** Hand every color back to the resolver. */
  resetColorOverrides: () => void;
  /** Change the control shape and size, popup radius, border width or shadow. */
  setShape: (patch: Partial<ShapeInputs>) => void;
  /**
   * Start from a pre-made theme: its settings replace the theme's own, and any
   * brands and densities stay on top. Returns a way back to the theme as it was.
   */
  applyPreset: (preset: ThemePreset) => () => void;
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
   * import). Semantic colors edited outside the builder load as color
   * overrides. Returns the file's other color, spacing, radius, component and
   * dimension values the builder re-derived differently (see
   * `utils/themeDiff.ts`). Empty for the builder's own unmodified export.
   */
  loadFromThemeJson: (theme: unknown) => ReplacedValue[];

  // Modes
  /**
   * The theme's own inputs, which every mode starts from. The flat input fields
   * above are a projection: of the base, or of the mode `editScope` names.
   */
  base: ThemeInputs;
  /** The theme's mode groups. A Light/Dark theme has the one implicit colour group. */
  modeGroups: ModeGroup[];
  /**
   * What the panels edit: `null` for the base, else one mode, whose overrides
   * the setters write. A group's default mode is the base, so it edits the base.
   */
  editScope: EditScope | null;
  /** The combination the preview shows, one mode per group. */
  previewSelection: Selection;
  /** The theme derived for `previewSelection`: what the preview renders. */
  preview: PreviewTheme;
  setEditScope: (scope: EditScope | null) => void;
  setPreviewSelection: (selection: Selection) => void;
  /**
   * Show some modes, and edit what they are made of: the header's menus. A
   * mode picked outside the colour group becomes what the panels edit (its
   * group's default, the base); a colour mode alone only changes the preview.
   * A combination a brand doesn't come in shows its nearest.
   */
  switchTheme: (selection: Selection) => void;
  /**
   * Add a brand, making the Brand group if there is none, and switch to it.
   * Returns where it went.
   */
  addBrand: () => EditScope;
  /**
   * Add a density mode, making the Density group if there is none. Returns
   * where it went.
   */
  addDensity: () => EditScope;
  /**
   * Set which colour modes a brand comes in: a mode of the brand group, or
   * the theme itself when there is none. A brand keeps Light or Dark.
   */
  setBrandColors: (brand: string | undefined, colors: BrandColors) => void;
  /**
   * Rename a brand. Its attribute value follows the name (`data-brand="globex"`
   * for Globex); the default brand keeps its own.
   */
  renameBrand: (brand: string, name: string) => void;
  /**
   * Remove a mode that isn't its group's default. A group left with one mode
   * goes, its default staying as the base.
   */
  deleteMode: (group: string, mode: string) => void;
  /** Add a group from a preset, before the colour group. Returns its id. */
  addModeGroup: (preset: ModeGroupPreset) => string;
  /** Remove a group and its modes' overrides. The colour group stays. */
  removeModeGroup: (group: string) => void;
  renameModeGroup: (group: string, name: string) => void;
  /** Add a mode to a group, without overrides. Returns its id. */
  addMode: (group: string, mode?: NewMode) => string;
  /** Remove a mode that isn't its group's default. */
  removeMode: (group: string, mode: string) => void;
  renameMode: (group: string, mode: string, name: string) => void;
  /**
   * Change a mode's id, its attribute value (`data-brand="globex"`). False when
   * the id isn't a slug or the group already has it.
   */
  setModeId: (group: string, mode: string, id: string) => boolean;
  moveMode: (group: string, mode: string, delta: -1 | 1) => void;
  /**
   * Make a mode its group's default. Its overrides move into the base, and the
   * group's other modes record what they change from that instead.
   */
  setGroupDefault: (group: string, mode: string) => void;
  /** The media query that picks a mode when a page sets no attribute for its group. */
  setModeMedia: (group: string, mode: string, media: string | null) => void;
  /** Drop the edit scope's overrides of `keys`, or all of them. */
  resetOverrides: (keys?: readonly BuilderInputKey[]) => void;
  /**
   * Add another theme.json as a mode: its inputs that differ from this theme's
   * base become the mode's overrides. A group that doesn't exist yet is made a
   * brand group whose default is this theme. Returns the new mode's id.
   */
  /**
   * Adds another theme as a mode of a group (a Brand group, made if `group`
   * names none), its settings that differ from the base as the overrides.
   * Returns where it went, which is a new group's id when one was made.
   */
  importAsMode: (
    theme: unknown,
    target: { group: string; name?: string },
  ) => { group: string; mode: string };
}

// ─── Modes ────────────────────────────────────────────────────────────────────

type ModeFields = Pick<
  BuilderState,
  "base" | "modeGroups" | "editScope" | "previewSelection" | "preview" | "previewMode"
> &
  DerivedTheme;

/** Whether a scope names a group's default mode, which is the base itself. */
function editsBase(groups: readonly ModeGroup[], scope: EditScope | null): boolean {
  return !scope || findGroup(groups, scope.group)?.default === scope.mode;
}

/**
 * Everything that follows from the base, the groups, the edit scope and the
 * preview selection: the flat fields (the scope's inputs, derived) and the
 * preview. Every action that changes one of the four ends here.
 */
function modeFields(
  base: ThemeInputs,
  modeGroups: ModeGroup[],
  editScope: EditScope | null,
  previewSelection: Selection,
): ModeFields {
  const scoped = editsBase(modeGroups, editScope)
    ? deriveTheme(base)
    : deriveTheme(scopeInputs(base, modeGroups, { [editScope!.group]: editScope!.mode }).inputs);
  const previewed = scopeInputs(base, modeGroups, previewSelection);
  // The usual case, nothing overridden and the base in the panels: share the
  // derived theme, so the preview's memo sees the same ramps.
  const derived =
    !previewed.overridden.length && editsBase(modeGroups, editScope)
      ? scoped
      : deriveTheme(previewed.inputs);
  const color = findGroup(modeGroups, COLOR_GROUP_ID);
  const colorMode = color && findMode(color, previewSelection[COLOR_GROUP_ID] ?? color.default);
  const scheme = colorMode?.scheme ?? "light";
  return {
    ...scoped,
    base,
    modeGroups,
    editScope,
    previewSelection,
    preview: { ...derived, scheme, contrast: colorMode?.contrast ?? "standard" },
    previewMode: scheme,
  };
}

/** `modeFields` with some of its four inputs changed. */
function withModeFields(
  state: BuilderState,
  next: Partial<Pick<BuilderState, "base" | "modeGroups" | "editScope" | "previewSelection">>,
): ModeFields {
  return modeFields(
    next.base ?? state.base,
    next.modeGroups ?? state.modeGroups,
    next.editScope !== undefined ? next.editScope : state.editScope,
    next.previewSelection ?? state.previewSelection,
  );
}

/**
 * Write a setter's result to what the panels edit: the base, or the scoped
 * mode's overrides. Only inputs are kept; ramps and scales are derived again.
 * A mode stores inputs alone, so its type steps are recomputed from them.
 */
function commitInputs(state: BuilderState, patch: Partial<DerivedTheme>): ModeFields {
  const inputs = Object.fromEntries(
    THEME_INPUT_KEYS.flatMap((k) => (k in patch ? [[k, patch[k]]] : [])),
  ) as Partial<ThemeInputs>;
  const scope = state.editScope;
  if (editsBase(state.modeGroups, scope)) {
    return withModeFields(state, { base: { ...state.base, ...inputs } });
  }
  const overrides = Object.fromEntries(
    BUILDER_INPUT_KEYS.flatMap((k) => (k in inputs ? [[k, inputs[k]]] : [])),
  );
  const modeGroups = state.modeGroups.map((g) =>
    g.id !== scope!.group
      ? g
      : {
          ...g,
          modes: g.modes.map((m) =>
            m.id !== scope!.mode ? m : { ...m, overrides: { ...m.overrides, ...overrides } },
          ),
        },
  );
  return withModeFields(state, { modeGroups });
}

/**
 * The state as the base has it: what export and save read. The flat fields
 * show whatever the panels edit, which can be one mode's overrides, and an
 * export taken then must still write the theme's own inputs.
 */
export function baseState(state: BuilderState): BuilderState {
  return editsBase(state.modeGroups, state.editScope)
    ? state
    : { ...state, ...deriveTheme(state.base) };
}

/** The colour mode a preview selection takes for a Light/Dark choice. */
function selectScheme(
  groups: readonly ModeGroup[],
  selection: Selection,
  scheme: "light" | "dark",
): Selection {
  const color = findGroup(groups, COLOR_GROUP_ID);
  const mode = color && colorModeForScheme(color, scheme);
  return mode ? { ...selection, [COLOR_GROUP_ID]: mode.id } : selection;
}

const SLUG = /^[a-z][a-z0-9-]*$/;

/** An id from a name, unique among `taken`: "High contrast" → "high-contrast". */
export function modeSlug(name: string, taken: readonly string[], fallback = "mode"): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^(?=[0-9])/, "m-") || fallback;
  let id = base;
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * A new mode's name when it isn't given one: "Brand 1", "Density 3". It counts
 * the group's modes (a brand group's default is the theme itself, so brands
 * start at 1) and skips any number a mode is already called, so deleting
 * Brand 1 and adding a brand doesn't make a second "Brand 3".
 */
function nextModeName(group: ModeGroup): string {
  const taken = new Set(group.modes.map((m) => m.name.trim()));
  let n = group.kind === "brand" ? group.modes.length : group.modes.length + 1;
  while (taken.has(`${group.name} ${n}`)) n++;
  return `${group.name} ${n}`;
}

/**
 * The Light/Dark/System setting a colour group amounts to, for the Light/Dark
 * export and the stylesheet header: its default's scheme, or System when a
 * light default has a dark mode that follows the OS.
 */
function exportDefaultFor(groups: readonly ModeGroup[], fallback: ExportDefaultMode): ExportDefaultMode {
  const color = findGroup(groups, COLOR_GROUP_ID);
  const mode = color && findMode(color, color.default);
  if (!color || !mode?.scheme) return fallback;
  const followsOs = color.modes.some(
    (m) => m.scheme === "dark" && /prefers-color-scheme:\s*dark/.test(m.media ?? ""),
  );
  return mode.scheme === "light" && followsOs ? "system" : mode.scheme;
}

/** `mode` with `overrides`, or without the field when there are none. */
function withOverrides(mode: Mode, overrides: Record<string, unknown>): Mode {
  const { overrides: _, ...rest } = mode;
  return Object.keys(overrides).length ? { ...rest, overrides } : rest;
}

/** `groups` with one group changed. */
function mapGroup(
  groups: readonly ModeGroup[],
  id: string,
  change: (group: ModeGroup) => ModeGroup,
): ModeGroup[] {
  return groups.map((g) => (g.id === id ? change(g) : g));
}

/**
 * The state after the groups (and perhaps the base) changed: an edit scope or
 * preview pick of a mode that's gone falls back, and the Light/Dark setting
 * follows the colour group.
 */
function regroup(
  state: BuilderState,
  changed: ModeGroup[],
  base: ThemeInputs = state.base,
): Partial<BuilderState> {
  const modeGroups = normalizeModes(changed);
  const scope = state.editScope;
  const group = scope && findGroup(modeGroups, scope.group);
  const editScope = scope && group && findMode(group, scope.mode) ? scope : null;
  const previewSelection = resolveSelection(
    modeGroups,
    Object.fromEntries(
      modeGroups.map((g) => {
        const picked = state.previewSelection[g.id];
        return [g.id, picked && findMode(g, picked) ? picked : g.default];
      }),
    ),
  );
  return {
    exportDefaultMode: exportDefaultFor(modeGroups, state.exportDefaultMode),
    ...modeFields(base, modeGroups, editScope, previewSelection),
  };
}

/**
 * A theme.json's default combination, as a Light/Dark document's flat
 * categories: what `buildStateFromTheme` reads the base from.
 */
function defaultCombination(doc: Record<string, unknown>, groups: ModeGroup[], tokenModes: Record<string, string[]>) {
  const defaults = defaultSelection(groups);
  const out: Record<string, unknown> = { ...doc };
  for (const category of TOKEN_CATEGORIES) {
    if (category in doc) out[category] = subtreeAt(doc[category], nestingPath(tokenModes[category] ?? [], defaults));
  }
  return out;
}

/** Limits on the advanced sizes, held by the controls and by a theme that's loaded. */
export const SHAPE_LIMITS = {
  // At least a pixel: a field with no border has nothing to show where it is.
  borderWidth: [1, 4],
  shadowX: [-24, 24],
  shadowY: [-24, 24],
  shadowBlur: [0, 60],
} as const;

export const INITIAL_INPUTS: ThemeInputs = {
  brandMode: "family",
  brandFamily: DEFAULT_BRAND_FAMILY,
  brandHex: DEFAULT_BRAND_HEX,
  brandShade: "1400",
  neutralMode: "family",
  neutralFamily: DEFAULT_NEUTRAL,
  neutralHex: DEFAULT_NEUTRAL_HEX,
  neutralTint: DEFAULT_NEUTRAL_TINT,
  contrastStandard: "wcag",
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
  typeScaleMode: "system",
  headingLineHeight: DEFAULT_LINE_HEIGHT,
  bodyLineHeight: DEFAULT_LINE_HEIGHT,
  lineHeightMode: "system",
  radiusBase: DEFAULT_RADIUS_BASE,
  spacingBaseUnit: DEFAULT_SPACING_BASE,
  typeScaleSteps: { ...typeSizeTokens },
  leadingSteps: { ...typeLeadingTokens },
  ...ADVANCED_DEFAULTS,
};

/** The builder's own block of a theme.json, empty when it has none. */
const builderExtension = (theme: unknown): Record<string, unknown> => {
  const ext = (theme as { $extensions?: Record<string, unknown> } | null)?.$extensions?.[
    "com.ui-organized.theme-builder"
  ];
  return ext && typeof ext === "object" ? (ext as Record<string, unknown>) : {};
};

/**
 * The primary button's colors, which the brand and primary shade controls set.
 * Moving one of those hands them back, or the control would do nothing.
 */
const isPrimaryColor = (token: string): boolean =>
  token.startsWith("--color-interactive-primary-") || token === "--color-interactive-contents";

function withoutPrimaryColors(state: BuilderState): Pick<ThemeInputs, "colorOverrides"> | object {
  const { light, dark } = state.colorOverrides;
  const names = [...Object.keys(light ?? {}), ...Object.keys(dark ?? {})];
  if (!names.some(isPrimaryColor)) return {};
  const kept = (group: Record<string, string> = {}) =>
    Object.fromEntries(Object.entries(group).filter(([token]) => !isPrimaryColor(token)));
  return { colorOverrides: compactOverrides({ light: kept(light), dark: kept(dark) }) };
}

/** `overrides` without a scheme that has none, so "none" is always `{}`. */
function compactOverrides(overrides: ColorOverrides): ColorOverrides {
  return Object.fromEntries(
    Object.entries(overrides).filter(([, group]) => group && Object.keys(group).length),
  );
}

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

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBuilderStore = create<BuilderState>((set, get) => ({
  // Inputs, everything derived from them, and the modes. A Light/Dark theme,
  // light in the preview, editing the base.
  ...modeFields(INITIAL_INPUTS, implicitV1Groups("light"), null, { [COLOR_GROUP_ID]: "light" }),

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
  presetName: null,
  activeExample: "overview" as ExampleId,
  styleGuideFocus: null,

  // Actions
  setBrandFamily: (name: string) =>
    set((state) => {
      const ramp = getCoreFamily(name);
      return commitInputs(state, {
        brandMode: "family",
        ...withoutPrimaryColors(state),
        brandFamily: name,
        brandRamp: ramp,
        brandHex: ramp["1400"]?.hex ?? DEFAULT_BRAND_HEX,
        // Keep the chosen primary accessible for the new ramp (snap if it isn't).
        brandShade: pickAccessibleShade(
          ramp,
          state.brandShade,
          state.neutralRamp,
          state.contrastStandard,
        ),
      });
    }),

  setBrandColor: (hex: string) =>
    set((state) => {
      const ramp = generateColorRamp(hex);
      return commitInputs(state, {
        ...withoutPrimaryColors(state),
        brandMode: "custom",
        brandHex: hex,
        brandRamp: ramp,
        // A custom hue may push the current shade out of the accessible band —
        // snap to the nearest shade whose button label still reads.
        brandShade: pickAccessibleShade(
          ramp,
          state.brandShade,
          state.neutralRamp,
          state.contrastStandard,
        ),
      });
    }),

  setBrandShade: (shade: string) =>
    set((state) => commitInputs(state, { ...withoutPrimaryColors(state), brandShade: shade })),

  // The picker only offers shades that pass the active standard, so the
  // selection has to be one of them. APCA rejects some mid-tones WCAG accepts
  // (1400 on several greens and yellows), so switching can move
  // the primary to the nearest shade that passes.
  // The shade is written only when it moves, so a brand that switches standard
  // records that alone and its summary doesn't claim a brand colour change.
  setContrastStandard: (standard: ContrastStandard) =>
    set((state) => {
      const shade = pickAccessibleShade(
        state.brandRamp,
        state.brandShade,
        state.neutralRamp,
        standard,
      );
      return commitInputs(
        state,
        shade === state.brandShade
          ? { contrastStandard: standard }
          : { contrastStandard: standard, brandShade: shade },
      );
    }),

  setNeutralFamily: (name: string) =>
    set((state) => {
      const tint = name === "grey" ? state.neutralTint : tintForTinted(state.neutralTint);
      const ramp = computeNeutralRamp("family", name, state.neutralHex, tint);
      return commitInputs(state, {
        neutralMode: "family",
        neutralFamily: name,
        neutralTint: tint,
        // Carry the picked family into the custom color too, the way
        // setBrandFamily does — so the color input shows what is on screen and
        // nudging it continues from here rather than jumping somewhere unrelated.
        neutralHex: ramp[NEUTRAL_HEX_STEP]?.hex ?? state.neutralHex,
        neutralRamp: ramp,
      });
    }),

  setNeutralColor: (hex: string) =>
    set((state) => {
      const tint = tintForTinted(state.neutralTint);
      return commitInputs(state, {
        neutralMode: "custom",
        neutralHex: hex,
        neutralTint: tint,
        neutralRamp: computeNeutralRamp("custom", state.neutralFamily, hex, tint),
      });
    }),

  setNeutralTint: (strength: number) =>
    set((state) =>
      commitInputs(state, {
        neutralTint: strength,
        neutralRamp: computeNeutralRamp(
          state.neutralMode,
          state.neutralFamily,
          state.neutralHex,
          strength,
        ),
      }),
    ),

  setHeadingFont: (family, weights, available) =>
    set((state) =>
      commitInputs(state, {
        headingFamily: family,
        headingWeights: weights,
        headingFontAvailable: available ?? state.headingFontAvailable,
      }),
    ),

  setBodyFont: (family, weights, available) =>
    set((state) =>
      commitInputs(state, {
        bodyFamily: family,
        bodyWeights: weights,
        bodyFontAvailable: available ?? state.bodyFontAvailable,
      }),
    ),

  setTypeScale: (base, ratio) =>
    set((state) => {
      const sizes = calculateTypeScale(base, ratio);
      return commitInputs(state, {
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
      });
    }),

  setHeadingLineHeight: (scale) =>
    set((state) =>
      commitInputs(state, {
        headingLineHeight: scale,
        lineHeightMode: "custom",
        leadingSteps: resolveLeadings(state.typeScaleSteps, "custom", scale, state.bodyLineHeight),
      }),
    ),

  setBodyLineHeight: (scale) =>
    set((state) =>
      commitInputs(state, {
        bodyLineHeight: scale,
        lineHeightMode: "custom",
        leadingSteps: resolveLeadings(
          state.typeScaleSteps,
          "custom",
          state.headingLineHeight,
          scale,
        ),
      }),
    ),

  resetTypeScale: () =>
    set((state) => {
      const sizes = { ...typeSizeTokens };
      return commitInputs(state, {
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
      });
    }),

  resetLineHeight: () =>
    set((state) =>
      commitInputs(state, {
        lineHeightMode: "system",
        headingLineHeight: DEFAULT_LINE_HEIGHT,
        bodyLineHeight: DEFAULT_LINE_HEIGHT,
        leadingSteps: resolveLeadings(
          state.typeScaleSteps,
          "system",
          DEFAULT_LINE_HEIGHT,
          DEFAULT_LINE_HEIGHT,
        ),
      }),
    ),

  setRadiusBase: (base) => set((state) => commitInputs(state, { radiusBase: base })),

  setSpacingBase: (base) =>
    set((state) => commitInputs(state, { spacingBaseUnit: Math.max(MIN_SPACING_BASE, base) })),

  setColorOverride: (scheme, token, value) =>
    set((state) => {
      const { [token]: _, ...rest } = state.colorOverrides[scheme] ?? {};
      return commitInputs(state, {
        colorOverrides: compactOverrides({
          ...state.colorOverrides,
          [scheme]: value === null ? rest : { ...rest, [token]: value },
        }),
      });
    }),

  resetColorOverrides: () => set((state) => commitInputs(state, { colorOverrides: {} })),

  setShape: (patch) => set((state) => commitInputs(state, patch)),

  applyPreset: (preset) => {
    const { base, themeName } = get();
    const inputs = { ...INITIAL_INPUTS, ...preset.inputs };
    set((state) => ({
      ...withModeFields(state, { base: { ...inputs, ...typeSteps(inputs) } }),
      // A name of the reader's own stays; a preset's goes with the preset.
      ...(state.themeName === "My Theme" || state.themeName === state.presetName
        ? { themeName: preset.id === "default" ? "My Theme" : preset.name }
        : {}),
      presetName: preset.name,
    }));
    return () => set((state) => ({ ...withModeFields(state, { base }), themeName }));
  },

  setIcons: (config) => set((state) => ({ icons: { ...state.icons, ...config } })),

  setActivePanel: (panel) => set(() => ({ activePanel: panel })),

  setThemeName: (name) => set(() => ({ themeName: name })),

  setExportDefaultMode: (mode) =>
    set((state) => {
      // The default brand has to come in the scheme a page starts in.
      const scheme = mode === "dark" ? "dark" : "light";
      if (!brandColorModes(state.modeGroups).some((m) => m.scheme === scheme)) return {};
      return {
        exportDefaultMode: mode,
        ...withModeFields(state, {
          modeGroups: withColorMedia(
            withColorDefault(state.modeGroups, mode),
            mode === "system",
          ),
        }),
      };
    }),
  setPreviewMode: (mode) =>
    set((state) =>
      withModeFields(state, {
        previewSelection: selectScheme(state.modeGroups, state.previewSelection, mode),
      }),
    ),
  setEditScope: (scope) =>
    set((state) => {
      if (scope) {
        const group = findGroup(state.modeGroups, scope.group);
        if (!group || !findMode(group, scope.mode)) return {};
      }
      return withModeFields(state, { editScope: scope });
    }),
  setPreviewSelection: (selection) =>
    set((state) =>
      withModeFields(state, { previewSelection: { ...state.previewSelection, ...selection } }),
    ),
  switchTheme: (selection) =>
    set((state) => {
      const previewSelection = resolveSelection(state.modeGroups, {
        ...state.previewSelection,
        ...selection,
      });
      // The group just picked from, if any outside the colour group.
      const focus = canonicalGroups(state.modeGroups).find(
        (g) => g.id !== COLOR_GROUP_ID && g.id in selection,
      );
      let editScope = state.editScope;
      if (focus) {
        const mode = previewSelection[focus.id];
        editScope =
          mode && mode !== focus.default
            ? { group: focus.id, mode }
            : editScopeFor(state.modeGroups, previewSelection);
      }
      return withModeFields(state, { previewSelection, editScope });
    }),
  addBrand: () => {
    const brands = get().modeGroups.find((g) => g.kind === "brand");
    let scope: EditScope;
    if (brands) {
      scope = { group: brands.id, mode: get().addMode(brands.id) };
    } else {
      // The preset makes the theme itself the first brand and a second to change.
      const group = get().addModeGroup("brand");
      const added = findGroup(get().modeGroups, group)!;
      scope = { group, mode: added.modes.find((m) => m.id !== added.default)!.id };
    }
    get().switchTheme({ [scope.group]: scope.mode });
    return scope;
  },

  addDensity: () => {
    const density = get().modeGroups.find((g) => g.kind === "density");
    if (density) return { group: density.id, mode: get().addMode(density.id) };
    const group = get().addModeGroup("density");
    const added = findGroup(get().modeGroups, group)!;
    return { group, mode: added.modes.find((m) => m.id !== added.default)!.id };
  },

  setBrandColors: (brand, colors) =>
    set((state) =>
      regroup(
        state,
        withBrandColors(state.modeGroups, brand, colors, state.exportDefaultMode === "system"),
      ),
    ),

  renameBrand: (brand, name) => {
    const brands = brandGroup(get().modeGroups);
    if (!brands || !findMode(brands, brand)) return;
    get().renameMode(brands.id, brand, name);
    if (brand === brands.default || !name.trim()) return;
    const taken = brands.modes.filter((m) => m.id !== brand).map((m) => m.id);
    get().setModeId(brands.id, brand, modeSlug(name, taken, "brand"));
  },

  deleteMode: (group, mode) => get().removeMode(group, mode),

  addModeGroup: (preset) => {
    const state = get();
    const taken = state.modeGroups.map((g) => g.id);
    const spec: Record<ModeGroupPreset, { name: string; kind: ModeGroupKind; modes: Mode[] }> = {
      // The theme as it is, and a brand to make different.
      brand: {
        name: "Brand",
        kind: "brand",
        modes: [
          { id: "default", name: "Default" },
          { id: "brand-1", name: "Brand 1" },
        ],
      },
      // Roomier spacing where the pointer is a finger.
      density: {
        name: "Density",
        kind: "density",
        modes: [
          { id: "default", name: "Default" },
          {
            id: "mobile",
            name: "Mobile",
            media: "(pointer: coarse)",
            overrides: { spacingBaseUnit: state.base.spacingBaseUnit + 1 },
          },
        ],
      },
      custom: {
        name: "Group",
        kind: "custom",
        modes: [
          { id: "default", name: "Default" },
          { id: "alternate", name: "Alternate" },
        ],
      },
    };
    const { name, kind, modes } = spec[preset];
    const id = modeSlug(preset === "custom" ? "group" : preset, taken);
    const group: ModeGroup = { id, name: taken.includes(preset) ? `${name} ${id.split("-").pop()}` : name, kind, default: modes[0]!.id, modes };
    const color = state.modeGroups.findIndex((g) => g.id === COLOR_GROUP_ID);
    const modeGroups = [...state.modeGroups];
    modeGroups.splice(color < 0 ? modeGroups.length : color, 0, group);
    set((s) => regroup(s, modeGroups));
    return id;
  },

  removeModeGroup: (group) =>
    set((state) =>
      group === COLOR_GROUP_ID ? {} : regroup(state, state.modeGroups.filter((g) => g.id !== group)),
    ),

  renameModeGroup: (group, name) =>
    set((state) => regroup(state, mapGroup(state.modeGroups, group, (g) => ({ ...g, name })))),

  addMode: (group, mode = {}) => {
    const state = get();
    const target = findGroup(state.modeGroups, group);
    if (!target) return "";
    const color = group === COLOR_GROUP_ID;
    const fallback = color
      ? `${mode.scheme === "dark" ? "Dark" : "Light"}${mode.contrast === "high" ? " high contrast" : ""}`
      : nextModeName(target);
    const name = mode.name?.trim() || fallback;
    const id = modeSlug(name, target.modes.map((m) => m.id));
    const next: Mode = {
      id,
      name,
      ...(color ? { scheme: mode.scheme ?? "light", contrast: mode.contrast ?? "standard" } : {}),
      ...(mode.media ? { media: mode.media } : {}),
    };
    set((s) => regroup(s, mapGroup(s.modeGroups, group, (g) => ({ ...g, modes: [...g.modes, next] }))));
    return id;
  },

  removeMode: (group, mode) =>
    set((state) => {
      const target = findGroup(state.modeGroups, group);
      if (!target || target.default === mode || target.modes.length < 2) return {};
      return regroup(
        state,
        mapGroup(state.modeGroups, group, (g) => ({ ...g, modes: g.modes.filter((m) => m.id !== mode) })),
      );
    }),

  renameMode: (group, mode, name) =>
    set((state) =>
      regroup(
        state,
        mapGroup(state.modeGroups, group, (g) => ({
          ...g,
          modes: g.modes.map((m) => (m.id === mode ? { ...m, name } : m)),
        })),
      ),
    ),

  setModeId: (group, mode, id) => {
    const state = get();
    const target = findGroup(state.modeGroups, group);
    if (!target || !findMode(target, mode)) return false;
    if (id === mode) return true;
    if (!SLUG.test(id) || findMode(target, id)) return false;
    const modeGroups = mapGroup(state.modeGroups, group, (g) => ({
      ...g,
      default: g.default === mode ? id : g.default,
      modes: g.modes.map((m) => (m.id === mode ? { ...m, id } : m)),
    }));
    set((s) => {
      const moved = (scope: EditScope | null) =>
        scope && scope.group === group && scope.mode === mode ? { group, mode: id } : scope;
      const previewSelection =
        s.previewSelection[group] === mode ? { ...s.previewSelection, [group]: id } : s.previewSelection;
      return regroup({ ...s, editScope: moved(s.editScope), previewSelection }, modeGroups);
    });
    return true;
  },

  moveMode: (group, mode, delta) =>
    set((state) =>
      regroup(
        state,
        mapGroup(state.modeGroups, group, (g) => {
          const from = g.modes.findIndex((m) => m.id === mode);
          const to = from + delta;
          if (from < 0 || to < 0 || to >= g.modes.length) return g;
          const modes = [...g.modes];
          modes.splice(to, 0, modes.splice(from, 1)[0]!);
          return { ...g, modes };
        }),
      ),
    ),

  setGroupDefault: (group, mode) =>
    set((state) => {
      const target = findGroup(state.modeGroups, group);
      if (!target || target.default === mode || !findMode(target, mode)) return {};
      // The new default is what a page gets without the attribute: it needs no query.
      const after = mapGroup(state.modeGroups, group, (g) => ({
        ...g,
        default: mode,
        modes: g.modes.map((m) => {
          if (m.id !== mode || !m.media) return m;
          const { media: _, ...rest } = m;
          return rest;
        }),
      }));
      const rebased = rebaseModes(state.base, state.modeGroups, after);
      let base = { ...state.base, ...(rebased.base as Partial<ThemeInputs>) };
      if (rebased.moved.some((k) => TYPE_STEP_INPUTS.has(k))) base = { ...base, ...typeSteps(base) };
      return regroup(state, rebased.groups, base);
    }),

  setModeMedia: (group, mode, media) =>
    set((state) =>
      regroup(
        state,
        mapGroup(state.modeGroups, group, (g) => ({
          ...g,
          modes: g.modes.map((m) => {
            if (m.id !== mode) return m;
            const { media: _, ...rest } = m;
            return media?.trim() && m.id !== g.default ? { ...rest, media: media.trim() } : rest;
          }),
        })),
      ),
    ),

  resetOverrides: (keys) =>
    set((state) => {
      const scope = state.editScope;
      if (!scope || editsBase(state.modeGroups, scope)) return {};
      return regroup(
        state,
        mapGroup(state.modeGroups, scope.group, (g) => ({
          ...g,
          modes: g.modes.map((m) => {
            if (m.id !== scope.mode) return m;
            const kept = Object.fromEntries(
              Object.entries(m.overrides ?? {}).filter(
                ([key]) => keys !== undefined && !keys.includes(key as BuilderInputKey),
              ),
            );
            return withOverrides(m, kept);
          }),
        })),
      );
    }),

  importAsMode: (theme, target) => {
    const state = get();
    const doc = (theme ?? {}) as Record<string, unknown>;
    readThemeDocument(doc);
    const inputs = readBuilderInputs(doc);
    const overrides = diffInputs(inputs, state.base as BuilderInputs) as Record<string, unknown>;
    const ext = (doc.$extensions as Record<string, { themeName?: unknown }> | undefined)?.[
      "com.ui-organized.theme-builder"
    ];
    const fileName = typeof ext?.themeName === "string" ? ext.themeName.trim() : "";
    let modeGroups = state.modeGroups;
    let groupId = target.group;
    if (!findGroup(modeGroups, groupId)) {
      groupId = get().addModeGroup("brand");
      // The preset's placeholder second brand gives way to the imported one.
      modeGroups = mapGroup(get().modeGroups, groupId, (g) => ({
        ...g,
        modes: g.modes.filter((m) => m.id === g.default),
      }));
    }
    const group = findGroup(modeGroups, groupId)!;
    const name = target.name?.trim() || fileName || nextModeName(group);
    const id = modeSlug(name, group.modes.map((m) => m.id));
    const mode = withOverrides({ id, name }, overrides);
    set((s) => regroup(s, mapGroup(modeGroups, groupId, (g) => ({ ...g, modes: [...g.modes, mode] }))));
    return { group: groupId, mode: id };
  },

  setActiveExample: (id) => set(() => ({ activeExample: id })),
  showStyleGuide: (section) =>
    set((state) => ({
      activeExample: "style-guide",
      styleGuideFocus: { section, nonce: (state.styleGuideFocus?.nonce ?? 0) + 1 },
    })),

  loadFromThemeJson: (theme) => {
    set((state) => {
      const doc = (
        theme && typeof theme === "object" && !Array.isArray(theme) ? theme : {}
      ) as Record<string, unknown>;
      const modes = readDocumentModes(doc);
      // A theme with mode groups is read whole first, so one that wouldn't
      // build fails here with its own errors, and its base comes from its
      // default combination.
      if (modes.version === 2) readThemeDocument(doc);
      const flat =
        modes.version === 2 ? defaultCombination(doc, modes.groups, modes.tokenModes) : theme;
      const loaded = { ...state, ...buildStateFromTheme(flat, state) };
      const modeGroups =
        modes.version === 2 ? modes.groups : implicitV1Groups(loaded.exportDefaultMode);
      return {
        ...loaded,
        exportDefaultMode: exportDefaultFor(modeGroups, loaded.exportDefaultMode),
        ...modeFields(
          inputsOf(loaded),
          modeGroups,
          null,
          selectScheme(modeGroups, defaultSelection(modeGroups), state.previewMode),
        ),
      };
    });
    const replaced = diffThemeTokens(theme, buildThemeTokens(get()));
    // Semantic colors edited outside the builder, in Figma say, are kept as
    // overrides. A theme with mode groups nests its colors by every group that
    // moves them, so an edit there has no one place to go and is reported.
    const state = get();
    if (!isLightDark(state)) return replaced;
    const shade = readBaseInputs(builderExtension(theme), undefined).brandShade;
    const edited = editedColors(
      theme,
      // A primary shade the file asked for and the loader moved, because no
      // label reads on it, stays moved.
      shade && shade !== state.brandShade
        ? replaced.filter((c) => !isPrimaryColor(`--${c.path.replace(/^color\.\w+\./, "color-").replace(/\./g, "-")}`))
        : replaced,
      state,
    );
    if (!edited) return replaced;
    const colorOverrides = compactOverrides({
      light: { ...state.colorOverrides.light, ...edited.light },
      dark: { ...state.colorOverrides.dark, ...edited.dark },
    });
    set((s) => withModeFields(s, { base: { ...s.base, colorOverrides } }));
    // What the kept colors move in turn (the chart scale, for a surface) isn't
    // something the file's author changed.
    const reported = new Set(replaced.map((c) => c.path));
    return diffThemeTokens(theme, buildThemeTokens(get())).filter((c) => reported.has(c.path));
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

  // The contrast standard the file was derived under. Every theme.json written
  // before the builder offered APCA was derived under WCAG 2.x, so a file with
  // no standard is one; reading it as anything else would re-derive its labels.
  const contrastStandard: ContrastStandard = ext.contrastStandard === "apca" ? "apca" : "wcag";

  // Clamp the imported primary to the accessible band for the resolved ramp,
  // judged by the label the imported neutral and standard will give it.
  const brandRamp = brand.brandRamp ?? state.brandRamp;
  const brandShade: string = pickAccessibleShade(
    brandRamp,
    ext.brand?.primaryShade ?? state.brandShade,
    neutralRamp,
    contrastStandard,
  );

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

  // Advanced settings. A theme that records none uses the defaults, whatever is
  // loaded now. Border width and shadow are each one variable, so an edit made
  // to it in Figma is read from the token tree.
  const recorded = readAdvancedInputs(ext);
  const limited = (key: keyof typeof SHAPE_LIMITS, token: any): number => {
    const [min, max] = SHAPE_LIMITS[key];
    const px = pxToNum(token?.$value, recorded[key] ?? ADVANCED_DEFAULTS[key]);
    return Math.min(max, Math.max(min, Math.round(px * 100) / 100));
  };
  const { border, shadow } = t.component ?? {};
  const advanced = {
    ...ADVANCED_DEFAULTS,
    ...recorded,
    borderWidth: limited("borderWidth", border?.width),
    shadowX: limited("shadowX", shadow?.x),
    shadowY: limited("shadowY", shadow?.y),
    shadowBlur: limited("shadowBlur", shadow?.blur),
  };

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
    contrastStandard,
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
    ...advanced,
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
