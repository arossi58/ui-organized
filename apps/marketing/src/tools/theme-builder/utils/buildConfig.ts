/**
 * Builds the portable theme config from builder state.
 *
 * The canonical artifact is a single **DTCG** (`$type`/`$value`) `theme.json`
 * that captures every parameter — the same token format the design system's own
 * `@ui-organized/tokens` are authored in, so it imports straight into code build
 * pipelines (Style Dictionary) and Figma (Tokens Studio plugin / Variables API).
 *
 * From that one source we also emit the derived web stylesheet (`theme.css`) and
 * a runtime `IconProvider` snippet (`icons.ts`) — icons are React context, not a
 * CSS variable or a Figma variable type, so they ride alongside the tokens in the
 * document's `$extensions` and are applied in code via the snippet.
 */

import {
  computeTypographyVars,
  computeSpacingVars,
  computeRadiusVars,
  computeComponentTokenVars,
  computeControlHeightVars,
  type CSSVarMap,
} from "./semanticMapping";
import { dimensionTokens } from "@ui-organized/tokens";
import { listPhrase, normalizeWeights, unservableWeights } from "../hooks/useGoogleFonts";
import { fontLinkTags, resolveThemeFonts } from "./buildFonts";
import { bundleFileName } from "./bundle";
import {
  resolveSemanticRefs,
  getAuthoredFamily,
  type SemanticRef,
  type ColorRamp,
} from "@ui-organized/utils";
import {
  COLOR_GROUP_ID,
  advancedExtension,
  canonicalGroups,
  colorGroup,
  comboKey,
  combinations,
  defaultSelection,
  findMode,
  iconsModuleSource,
  isV1Expressible,
  modeSwitchSnippet,
  nestByDeps,
  staticDeps,
  withModes,
  type ModeGroup,
  type Selection,
  type TokenCategory,
} from "@ui-organized/tokens/theme-document";
import { deriveTheme, scopeInputs, type DerivedTheme } from "../state/deriveTheme";
import type { BuilderState, IconLibrary } from "../state/themeState";

// ─── DTCG token primitives ──────────────────────────────────────────────────────

type DtcgType = "color" | "dimension" | "fontFamily" | "fontWeight";
interface DtcgToken {
  $type: DtcgType;
  $value: string | number;
}
type DtcgGroup = { [key: string]: DtcgToken | DtcgGroup };

/** npm package that ships each icon library — surfaced in the README + snippet. */
const ICON_PACKAGES: Record<IconLibrary, string> = {
  lucide: "lucide-react",
  tabler: "@tabler/icons-react",
  heroicons: "@heroicons/react",
};

// ─── Color: reference-preserving semantic tokens + primitive layer ──────────────

/** A semantic token's `$value`: a DTCG reference to its primitive, or a raw literal. */
function refValue(ref: SemanticRef): string {
  return ref.kind === "alias" ? `{primitive.color.${ref.group}.${ref.step}}` : ref.value;
}

/**
 * Turn a `{ "--color-surface-base": <SemanticRef> }` map into a nested group
 * keyed by category, e.g. `surface.base`. The bare `--brand` token maps to
 * `brand`. Each leaf `$value` is a DTCG alias `{primitive.color.…}` when the
 * token references a primitive, or a raw `#hex`/`rgba()` literal otherwise —
 * mirroring the semantic taxonomy of the shipped color tokens.
 */
function colorTokensFromRefs(refs: Record<string, SemanticRef>): DtcgGroup {
  const group: DtcgGroup = {};
  for (const [cssVar, ref] of Object.entries(refs)) {
    const name = cssVar.replace(/^--/, "");
    const token: DtcgToken = { $type: "color", $value: refValue(ref) };

    if (!name.startsWith("color-")) {
      // Bare tokens like `brand` sit at the top of the mode group.
      group[name] = token;
      continue;
    }

    const rest = name.slice("color-".length);
    const dash = rest.indexOf("-");
    if (dash === -1) {
      group[rest] = token;
      continue;
    }
    const category = rest.slice(0, dash);
    const leaf = rest.slice(dash + 1);
    const bucket = (group[category] ??= {}) as DtcgGroup;
    bucket[leaf] = token;
  }
  return group;
}

/**
 * The `primitive.color` layer — for every color family the theme *uses* (any
 * semantic token aliases at least one of its steps), the **full** ramp is
 * emitted, not just the referenced steps: if a swatch is in play, designers get
 * all 24 shades to work with in Figma. Only families that go unused are dropped,
 * so the export still ships a relevant subset of the 37-family library rather
 * than everything.
 *
 * Groups: `brand`, `neutral` (the swappable roles, resolved from the chosen
 * ramps) and the fixed functional families (`lima`, `cerulean`, `crimson`, …,
 * resolved from their core ramp). Steps carry the resolved hex, which the
 * semantic tokens reference as `{primitive.color.<group>.<step>}`.
 */
function buildPrimitiveColors(
  modes: Record<string, SemanticRef>[],
  rampFor: (group: string) => ColorRamp | undefined,
): DtcgGroup {
  const usedGroups = new Set<string>();
  for (const refs of modes) {
    for (const ref of Object.values(refs)) {
      if (ref.kind === "alias") usedGroups.add(ref.group);
    }
  }

  const color: DtcgGroup = {};
  for (const group of [...usedGroups].sort()) {
    const ramp = rampFor(group);
    if (!ramp) continue;
    const g: DtcgGroup = {};
    for (const step of Object.keys(ramp).sort((a, b) => Number(a) - Number(b))) {
      const hex = ramp[step]?.hex;
      if (hex) g[step] = { $type: "color", $value: hex };
    }
    color[group] = g;
  }
  return { color };
}

// ─── Typography ─────────────────────────────────────────────────────────────────

function typographyTokens(state: DerivedTheme): DtcgGroup {
  // Reuse the exact same computation the CSS export uses, so JSON ↔ CSS agree.
  const vars = computeTypographyVars(
    state.headingFamily,
    state.bodyFamily,
    state.headingWeights,
    state.bodyWeights,
    state.typeScaleSteps,
    state.leadingSteps,
  );

  const size: DtcgGroup = {};
  const leading: DtcgGroup = {};
  for (const [cssVar, value] of Object.entries(vars)) {
    if (cssVar.startsWith("--type-size-")) {
      size[cssVar.slice("--type-size-".length)] = { $type: "dimension", $value: value };
    } else if (cssVar.startsWith("--type-leading-")) {
      leading[cssVar.slice("--type-leading-".length)] = { $type: "dimension", $value: value };
    }
  }

  const weightToken = (n: number): DtcgToken => ({ $type: "fontWeight", $value: n });

  return {
    font: {
      heading: { $type: "fontFamily", $value: state.headingFamily },
      body: { $type: "fontFamily", $value: state.bodyFamily },
    },
    weight: {
      "heading-default": weightToken(state.headingWeights.default ?? 400),
      "heading-emphasis": weightToken(state.headingWeights.emphasis ?? 500),
      "heading-strong": weightToken(state.headingWeights.strong ?? 600),
      "heading-heavy": weightToken(state.headingWeights.heavy ?? 700),
      "body-default": weightToken(state.bodyWeights.default ?? 400),
      "body-emphasis": weightToken(state.bodyWeights.emphasis ?? 500),
      "body-strong": weightToken(state.bodyWeights.strong ?? 600),
      "body-heavy": weightToken(state.bodyWeights.heavy ?? 700),
    },
    size,
    leading,
  };
}

// ─── Spacing / radius / component aliases ───────────────────────────────────────

function dimensionTokensFromMap(map: CSSVarMap, stripPrefix: string): DtcgGroup {
  const group: DtcgGroup = {};
  for (const [cssVar, value] of Object.entries(map)) {
    group[cssVar.replace(/^--/, "").replace(stripPrefix, "")] = {
      $type: "dimension",
      $value: value,
    };
  }
  return group;
}

/**
 * Component-level aliases → `radius.*` / `button.*` / `control-height.*` /
 * `border.*` / `shadow.*`.
 * `control-height` keeps the word "height" so the Figma importer scopes the
 * variable to WIDTH_HEIGHT.
 */
function componentTokens(state: DerivedTheme): DtcgGroup {
  const vars = {
    ...computeComponentTokenVars(state.borderRadius, state.spacingScale, state),
    ...computeControlHeightVars(state.leadingSteps, state.spacingScale, state.controlSize),
  };
  const radius: DtcgGroup = {};
  const button: DtcgGroup = {};
  const controlHeight: DtcgGroup = {};
  const border: DtcgGroup = {};
  const shadow: DtcgGroup = {};
  for (const [cssVar, value] of Object.entries(vars)) {
    const name = cssVar.replace(/^--/, "");
    const token: DtcgToken = { $type: "dimension", $value: value };
    if (name.startsWith("control-height-")) {
      controlHeight[name.slice("control-height-".length)] = token;
    } else if (name.startsWith("radius-")) {
      radius[name.slice("radius-".length)] = token;
    } else if (name.startsWith("Button-")) {
      button[name.slice("Button-".length).toLowerCase()] = token;
    } else if (name.startsWith("border-")) {
      border[name.slice("border-".length)] = token;
    } else if (name.startsWith("shadow-")) {
      shadow[name.slice("shadow-".length)] = token;
    }
  }
  return { radius, button, "control-height": controlHeight, border, shadow };
}

// ─── Theme JSON (DTCG document) ─────────────────────────────────────────────────

/** The theme's mode groups; a state from before mode groups has the implicit Light/Dark. */
function groupsOf(state: BuilderState): ModeGroup[] {
  return canonicalGroups(state.modeGroups);
}

/** Whether the theme is one Light/Dark colour group: written exactly as before mode groups. */
export function isLightDark(state: BuilderState): boolean {
  const groups = groupsOf(state);
  return isV1Expressible(groups, staticDeps(groups));
}

/**
 * The theme as DTCG tokens: the `theme.json` in the bundle. A Light/Dark theme
 * is written as it always was; a theme with other modes nests each category
 * by the groups it varies by (see `modeTokens`).
 */
export function buildThemeTokens(state: BuilderState): Record<string, unknown> {
  return isLightDark(state) ? lightDarkTokens(state) : modeTokens(state);
}

function lightDarkTokens(state: BuilderState): Record<string, unknown> {
  const advanced = advancedExtension(state);
  const colorOpts = {
    brandRamp: state.brandRamp,
    neutralRamp: state.neutralRamp,
    brandShade: state.brandShade,
    contrastStandard: state.contrastStandard,
  };

  // Reference-preserving semantic colors per mode — `alias` tokens keep their
  // link to a primitive step; `raw` tokens are literals with no primitive.
  const light = resolveSemanticRefs("light", {
    ...colorOpts,
    overrides: state.colorOverrides.light,
  });
  const dark = resolveSemanticRefs("dark", {
    ...colorOpts,
    overrides: state.colorOverrides.dark,
  });

  // Full ramp per primitive group: brand/neutral track the chosen ramps; every
  // other (functional) group resolves to its fixed core family, as authored.
  // Authored, not getCoreFamily's lightness-matched neutrals: a tinted neutral
  // referenced by name (the chart palette's slate and mauve slots) means that
  // exact colour, which is what resolveSemanticColors and variables.css emit.
  const rampFor = (group: string): ColorRamp | undefined =>
    group === "brand"
      ? state.brandRamp
      : group === "neutral"
        ? state.neutralRamp
        : getAuthoredFamily(group);

  return {
    $description: `${state.themeName || "My Theme"}, exported from the UI Organized Theme Builder`,
    $extensions: {
      "com.ui-organized.theme-builder": {
        themeName: state.themeName || "My Theme",
        brand:
          state.brandMode === "custom"
            ? { mode: "custom", hex: state.brandHex, primaryShade: state.brandShade }
            : { mode: "family", family: state.brandFamily, primaryShade: state.brandShade },
        // The standard the label and contrast-derived roles were resolved
        // under; a load needs it to re-derive the same colors. Written only for
        // APCA: a file without it means WCAG 2.x, as every older export does.
        ...(state.contrastStandard === "apca" ? { contrastStandard: "apca" } : {}),
        neutral:
          state.neutralMode === "custom"
            ? {
                mode: "custom",
                hex: state.neutralHex,
                tint: state.neutralTint,
                // Kept so a reader that predates tinting still finds a family.
                family: state.neutralFamily,
              }
            : { mode: "family", family: state.neutralFamily, tint: state.neutralTint },
        typeScale: {
          base: state.typeScaleBase,
          ratio: state.typeScaleRatio,
          mode: state.typeScaleMode,
        },
        // Parametric inputs the resolved token tree can't fully express — kept so
        // the theme can be loaded *back* into the builder exactly (and survives a
        // Figma round-trip via the plugin, which stashes this whole block). `mode`
        // records whether the scale/leadings are the design-system defaults
        // ("system") or user-customized ("custom").
        lineHeight: {
          heading: state.headingLineHeight,
          body: state.bodyLineHeight,
          mode: state.lineHeightMode,
        },
        radius: { base: state.radiusBase },
        spacing: { baseUnit: state.spacingBaseUnit },
        // The advanced settings that aren't the default. Written only when the
        // theme uses one, so a theme that doesn't reads as it always did.
        ...(advanced ? { advanced } : {}),
        // Icons are runtime React config (IconProvider), not a CSS/Figma variable
        // type — captured here and emitted as icons.ts for code consumers.
        icons: { ...state.icons, package: ICON_PACKAGES[state.icons.library] },
        // Which mode the derived stylesheet puts on bare `:root`. A CSS-emit
        // concern with no token of its own, so it lives here and round-trips.
        exportDefaultMode: state.exportDefaultMode,
        // Font provenance. `type.font.*` already names the families, but not that
        // they're Google Fonts nor which weights each one actually ships — and
        // without that a consumer can't load them, and we can't tell them which
        // of their weights the browser will be synthesising.
        fonts: {
          provider: "google",
          heading: {
            family: state.headingFamily,
            weights: normalizeWeights(Object.values(state.headingWeights)),
            available: normalizeWeights(state.headingFontAvailable),
          },
          body: {
            family: state.bodyFamily,
            weights: normalizeWeights(Object.values(state.bodyWeights)),
            available: normalizeWeights(state.bodyFontAvailable),
          },
        },
      },
    },
    // Full ramps for every color family this theme uses — the alias targets
    // below. Maps to a single-mode "Primitives" variable collection in Figma.
    primitive: buildPrimitiveColors([light, dark], rampFor),
    color: {
      // Two modes — map these to a "Semantic" collection's Light/Dark modes;
      // each token aliases a primitive (or carries a raw literal).
      light: colorTokensFromRefs(light),
      dark: colorTokensFromRefs(dark),
    },
    type: typographyTokens(state),
    spacing: dimensionTokensFromMap(computeSpacingVars(state.spacingScale), "spacing-"),
    "border-radius": dimensionTokensFromMap(
      computeRadiusVars(state.borderRadius),
      "border-radius-",
    ),
    component: componentTokens(state),
    // Fixed layout sizes (`--dimension-01…12`). Not builder-controlled, but the
    // component CSS reads them — `--dimension-06` is the sidebar rail — so the
    // export has to carry them or a theme is quietly incomplete. The z-index
    // scale is deliberately CSS-only: stacking order has no Figma equivalent.
    // Key order here is JS's, not ours: "10".."12" are valid array indices, so
    // they hoist ahead of "01".."09" no matter how the object is built. Same as
    // the existing `spacing` / `border-radius` groups, and equally harmless —
    // consumers read this by key. The CSS emit re-sorts, where order is visible.
    dimension: Object.fromEntries(
      Object.entries(dimensionTokens).map(([step, value]) => [
        step,
        { $type: "dimension", $value: value } satisfies DtcgToken,
      ]),
    ),
  };
}

export function buildThemeJson(state: BuilderState): string {
  return JSON.stringify(buildThemeTokens(state), null, 2) + "\n";
}

// ─── Themes with mode groups ────────────────────────────────────────────────────

/** The inputs that pick each swappable ramp. */
const RAMP_INPUTS = {
  brand: ["brandMode", "brandFamily", "brandHex"],
  neutral: ["neutralMode", "neutralFamily", "neutralHex", "neutralTint"],
} as const;

/** What a ramp is, by the inputs that pick it: two combinations with the same key share it. */
const rampKey = {
  brand: (t: DerivedTheme) =>
    t.brandMode === "custom" ? `custom:${t.brandHex}` : `family:${t.brandFamily}`,
  neutral: (t: DerivedTheme) =>
    t.neutralMode === "custom"
      ? `custom:${t.neutralHex}:${t.neutralTint}`
      : `family:${t.neutralFamily}:${t.neutralTint}`,
};

/**
 * A primitive group per distinct brand (or neutral) ramp. The base's keeps the
 * role's name, `brand`; another is named for the mode that picks it,
 * `brand-globex`, or `brand-<group>-<mode>` if that is taken: the names
 * `uiorg theme merge` gives, so a merged theme and the builder's own export of
 * it line up.
 */
function rampNames(
  role: "brand" | "neutral",
  base: DerivedTheme,
  groups: readonly ModeGroup[],
  combos: ReadonlyArray<{ selection: Selection; theme: DerivedTheme }>,
): { nameFor: (t: DerivedTheme) => string; ramps: Map<string, ColorRamp> } {
  const key = rampKey[role];
  const inputs: readonly string[] = RAMP_INPUTS[role];
  const rampOf = (t: DerivedTheme) => (role === "brand" ? t.brandRamp : t.neutralRamp);
  const names = new Map<string, string>([[key(base), role]]);
  const ramps = new Map<string, ColorRamp>([[role, rampOf(base)]]);
  for (const { selection, theme } of combos) {
    if (names.has(key(theme))) continue;
    // The last group whose mode sets one of the inputs: its value is the one in force.
    let picker: { group: string; mode: string } | undefined;
    for (const group of groups) {
      const mode = findMode(group, selection[group.id] ?? group.default);
      if (mode && Object.keys(mode.overrides ?? {}).some((k) => inputs.includes(k))) {
        picker = { group: group.id, mode: mode.id };
      }
    }
    const taken = new Set(ramps.keys());
    const first = picker ? `${role}-${picker.mode}` : `${role}-2`;
    let name = first;
    if (taken.has(name) && picker) name = `${role}-${picker.group}-${picker.mode}`;
    for (let n = 2; taken.has(name); n++) name = `${first}-${n}`;
    names.set(key(theme), name);
    ramps.set(name, rampOf(theme));
  }
  return { nameFor: (t) => names.get(key(t))!, ramps };
}

/**
 * A theme with mode groups: every combination derived from the base and its
 * modes' overrides, each category nested by the groups that move it
 * (`staticDeps`), and the groups recorded in the builder extension.
 *
 * A colour mode resolves its semantic map from its scheme and contrast; each
 * distinct brand or neutral ramp gets a primitive group of its own, which that
 * combination's colours alias.
 */
function modeTokens(state: BuilderState): Record<string, unknown> {
  const groups = groupsOf(state);
  const deps = staticDeps(groups);
  const ids = groups.map((g) => g.id);
  const defaults = defaultSelection(groups);
  const base = deriveTheme(state.base);

  const themes = new Map<string, DerivedTheme>();
  const themeFor = (selection: Selection): DerivedTheme => {
    const full = { ...defaults, ...selection };
    const key = comboKey(ids, full);
    let theme = themes.get(key);
    if (!theme) {
      theme = deriveTheme(scopeInputs(state.base, groups, full).inputs);
      themes.set(key, theme);
    }
    return theme;
  };
  const combos = combinations(groups).map((selection) => ({ selection, theme: themeFor(selection) }));
  const brand = rampNames("brand", base, groups, combos);
  const neutral = rampNames("neutral", base, groups, combos);

  const color = colorGroup(groups);
  const refs = new Map<string, Record<string, SemanticRef>>();
  const refsFor = (selection: Selection): Record<string, SemanticRef> => {
    const full = { ...defaults, ...selection };
    const key = comboKey(deps.color, full);
    const cached = refs.get(key);
    if (cached) return cached;
    const theme = themeFor(full);
    const mode = findMode(color, full[COLOR_GROUP_ID]!)!;
    const renamed: Record<string, string> = {
      brand: brand.nameFor(theme),
      neutral: neutral.nameFor(theme),
    };
    const resolved = resolveSemanticRefs(mode.scheme ?? "light", {
      brandRamp: theme.brandRamp,
      neutralRamp: theme.neutralRamp,
      brandShade: theme.brandShade,
      contrast: mode.contrast ?? "standard",
      contrastStandard: theme.contrastStandard,
      overrides: theme.colorOverrides[mode.scheme ?? "light"],
    });
    const out = Object.fromEntries(
      Object.entries(resolved).map(([cssVar, ref]) => [
        cssVar,
        ref.kind === "alias" && renamed[ref.group] ? { ...ref, group: renamed[ref.group]! } : ref,
      ]),
    );
    refs.set(key, out);
    return out;
  };
  const rampFor = (group: string): ColorRamp | undefined =>
    brand.ramps.get(group) ?? neutral.ramps.get(group) ?? getAuthoredFamily(group);

  const nested = (category: TokenCategory, tree: (theme: DerivedTheme) => DtcgGroup) =>
    nestByDeps(groups, deps[category], (selection) => tree(themeFor(selection)));

  // The base's document supplies the description, the extension's inputs and
  // the layout constants; every category that can vary is rebuilt.
  const doc: Record<string, unknown> = {
    ...lightDarkTokens({ ...state, ...base }),
    primitive: buildPrimitiveColors(combinations(groups, deps.color).map(refsFor), rampFor),
    color: nestByDeps(groups, deps.color, (selection) => colorTokensFromRefs(refsFor(selection))),
    type: nested("type", typographyTokens),
    spacing: nested("spacing", (t) =>
      dimensionTokensFromMap(computeSpacingVars(t.spacingScale), "spacing-"),
    ),
    "border-radius": nested("border-radius", (t) =>
      dimensionTokensFromMap(computeRadiusVars(t.borderRadius), "border-radius-"),
    ),
    component: nested("component", componentTokens),
  };
  return withModes(doc, groups, deps);
}

/** The groups each Figma collection varies by, as the Theme Import plugin builds them. */
const FIGMA_COLLECTIONS: Array<[string, TokenCategory[]]> = [
  ["Semantic", ["color"]],
  ["Scale", ["spacing", "border-radius", "component", "dimension"]],
  ["Typography", ["type"]],
];

/**
 * The modes each Figma collection gets from the Theme Import plugin: one per
 * combination of the groups that vary its categories.
 */
export function figmaCollectionModes(
  groups: readonly ModeGroup[],
): Array<{ name: string; groups: string[]; count: number }> {
  const deps = staticDeps(groups);
  return FIGMA_COLLECTIONS.map(([name, categories]) => {
    const varying = canonicalGroups(groups).filter((g) =>
      categories.some((c) => deps[c].includes(g.id)),
    );
    return {
      name,
      groups: varying.map((g) => g.name),
      // A brand in only some colour modes has no Figma mode for the others.
      count: combinations(
        groups,
        varying.map((g) => g.id),
      ).length,
    };
  });
}

/** "Semantic: Brand × Color, 6 modes" per collection. */
function figmaModeSummary(groups: readonly ModeGroup[]): string[] {
  return figmaCollectionModes(groups).map(({ name, groups: varying, count }) =>
    varying.length
      ? `**${name}**: ${varying.join(" × ")}, ${count} mode${count === 1 ? "" : "s"}`
      : `**${name}**: one mode`,
  );
}

/** The README's account of the theme's modes, for a theme with mode groups. */
function modesReadme(state: BuilderState): string {
  const groups = groupsOf(state);
  const { html, js } = modeSwitchSnippet(groups);
  const rows = groups.map((g) => {
    const modes = g.modes.map((m) => {
      const extra = [
        m.id === g.default ? "default" : "",
        m.media ? `follows \`${m.media}\`` : "",
        m.colorModes ? `only in ${m.colorModes.map((id) => `\`${id}\``).join(", ")}` : "",
      ]
        .filter(Boolean)
        .join(", ");
      return `\`${m.id}\` (${m.name}${extra ? `, ${extra}` : ""})`;
    });
    return `- **${g.name}**, \`data-${g.id}\`: ${modes.join(", ")}`;
  });
  const sparse = groups.some((g) => g.modes.some((m) => m.colorModes));
  return `Each mode group has its own attribute, and they combine: any mode of one
group with any mode of another. A mode with a media query is the one a page gets
when it sets no attribute for that group and the query matches.${
    sparse
      ? ` A mode marked "only in" comes in those colour modes alone; asked for in
another, a page shows its nearest one, so Dark on a light-only brand shows Light.`
      : ""
  }

${rows.join("\n")}

Pin the defaults in your HTML so the first frame paints correctly, before any
JavaScript runs, and switch a group by its attribute; there is nothing to
re-import. An attribute on any element switches that part of the page:

\`\`\`html
${html}
\`\`\`

\`\`\`ts
${js}
\`\`\`

Setting an attribute is a DOM mutation, so nothing re-renders on its own. Code
that reads resolved token values needs a \`MutationObserver\` on the attributes.`;
}

// ─── icons.ts (IconProvider settings) ──────────────────────────────────────────

/**
 * The bundle's `icons.ts`, written by the same function the `uiorg` CLI uses to
 * bring an older bundle's copy up to date. It imports nothing, so Svelte, Vue
 * and Angular apps take it as React apps do (see `iconsModuleSource`).
 */
export function buildIconsModule(state: BuilderState): string {
  const { library, style, strokeAdjustment, baseSize, baseStroke } = state.icons;
  return iconsModuleSource({ library, style, strokeAdjustment, baseSize, baseStroke });
}

// ─── README ──────────────────────────────────────────────────────────────────────

export function buildReadme(state: BuilderState): string {
  const name = state.themeName || "My Theme";
  const pkg = ICON_PACKAGES[state.icons.library];
  const fonts = resolveThemeFonts(state);
  const familyList = fonts.map((f) => `**${f.family}**`).join(" and ");

  // Weights the chosen families don't ship. Google answers 200 and omits the
  // face, so the browser synthesises it — which is worth saying out loud in the
  // README rather than leaving someone to wonder why their bold looks smeared.
  const synthesised = [
    {
      role: "heading",
      family: state.headingFamily,
      missing: unservableWeights(Object.values(state.headingWeights), state.headingFontAvailable),
    },
    {
      role: "body",
      family: state.bodyFamily,
      missing: unservableWeights(Object.values(state.bodyWeights), state.bodyFontAvailable),
    },
  ].filter((f) => f.missing.length > 0);

  const lightDark = isLightDark(state);
  const mode = state.exportDefaultMode;
  const rootMode = mode === "system" ? "light" : mode;
  const defaultLine =
    mode === "system"
      ? "`:root` is light and follows `prefers-color-scheme` when no `data-theme` is set."
      : `\`:root\` is **${mode}**, which is what a page renders as before any \`data-theme\` is set.`;

  const brandSummary =
    state.brandMode === "custom" ? `custom \`${state.brandHex}\`` : `\`${state.brandFamily}\``;
  const neutralBase =
    state.neutralMode === "custom"
      ? `custom \`${state.neutralHex}\``
      : `\`${state.neutralFamily}\``;
  const neutralSummary =
    state.neutralTint > 0
      ? `${neutralBase}, tinted at a peak chroma of ${state.neutralTint.toFixed(3)}`
      : `${neutralBase}, untinted`;

  const contrastSummary =
    state.contrastStandard === "apca"
      ? `The button label, primary fill states, link color and outline-button fills
were chosen to clear APCA Lc 60. APCA is the candidate contrast method for WCAG 3
and reads mid-tones differently from WCAG 2.x, so some of these pairs may fall
below WCAG 2.x AA (4.5:1). Check them if you need to conform to WCAG 2.x.`
      : `The button label, primary fill states, link color and outline-button fills
were chosen to clear WCAG 2.x AA (4.5:1).`;

  return `# ${name}

Exported from the UI Organized Theme Builder. The DTCG tokens are the source of
truth; the other files are derived from them for code and Figma to consume.

Brand is ${brandSummary} at shade \`${state.brandShade}\`. The neutral ramp, which
drives every surface, border and content color, is ${neutralSummary}. Tinted
neutrals hold the untinted ramp's per-step lightness, giving up at most 0.02 at
the lightest steps where sRGB is too narrow to hold the tint otherwise, so no
token pair crosses a WCAG threshold.

${contrastSummary}

## Files

${
    lightDark
      ? `- **theme.json**: DTCG design tokens (the canonical config). \`primitive.color\`
  holds the full ramps of every color family this theme uses; \`color.light\` /
  \`color.dark\` are the semantic tokens, each **referencing** a primitive
  (\`{primitive.color.…}\`) or carrying a raw literal. Typography, spacing, radius,
  dimension and component aliases are theme-independent. Icon settings live under
  \`$extensions["com.ui-organized.theme-builder"].icons\`.`
      : `- **theme.json**: DTCG design tokens (the canonical config). \`primitive.color\`
  holds the full ramps of every color family this theme uses, one group per brand
  or neutral ramp its modes pick. Each category is nested by the mode groups that
  change it (\`color.<brand>.<color mode>\`, say), and the groups themselves are
  listed under \`$extensions["com.ui-organized.theme-builder"].modeGroups\`. Semantic
  colors **reference** a primitive (\`{primitive.color.…}\`) or carry a raw
  literal. Icon settings live under the same extension's \`icons\`.`
  }
- **theme.css**: derived web stylesheet (CSS custom properties for ${lightDark ? "both modes" : "every combination of modes"}).
  Use this if you just want to drop the theme into a web app.
- **icons.ts**: \`IconProvider\` config. Icons are React context, not a CSS or
  Figma variable, so they are applied in code rather than through the tokens.
- **fonts.ts**: the typefaces this theme names, with the stylesheet URL that
  loads each one. \`theme.css\` can name a font but cannot efficiently fetch it,
  so loading is left to your document head.

## Quick start

Point the CLI at this bundle and it files everything where your project keeps
things, then tells you what's left to do:

\`\`\`sh
npx @ui-organized/cli theme ${bundleFileName(state.themeName)}
\`\`\`

No install step. Before writing anything it checks that this theme defines every
custom property the components read, that the typefaces below can actually load,
and that nothing in your own CSS will silently override them. Add \`--dry-run\`
to see the plan and the findings without touching your files.

In an app made with \`npm create @ui-organized\`, there is less still: replace
the app's \`src/theme/\` folder with this one and restart \`dev\`. Its \`dev\` and
\`build\` scripts write the fonts and default mode into the page for you.

The rest of this file is what the CLI does, in case you'd rather do it by hand.

## Use in code (web)

Install the library, then import the stylesheets **in this order** at your app
entry:

\`\`\`ts
// src/main.tsx
import '@ui-organized/tokens/variables.css'  // 1. token baseline (optional)
import '@ui-organized/react/styles'          // 2. component styles
import './styles/theme.css'                  // 3. this export, after the baseline so it wins
import './index.css'                         // 4. your own layout, last
\`\`\`

Order is load-bearing. \`theme.css\` and any baseline token stylesheet both
declare on \`:root\`, and \`:root\` vs \`:root\` is a specificity tie, decided by
source order. Import the theme earlier and the baseline silently wins.

This file is self-contained: it carries the resolved colors *and* the
theme-independent constants (\`--dimension-*\`, \`--z-index-*\`) the component
styles need, so \`@ui-organized/tokens/variables.css\` is optional. Add it *before*
\`theme.css\` if you also want the raw primitive ramps to reference directly.

### Modes

${
  lightDark
    ? `${defaultLine} Switch modes by attribute; there is nothing to re-import:

\`\`\`ts
document.documentElement.setAttribute('data-theme', 'light')  // or 'dark'
\`\`\`

Pin the default in your HTML so the first frame paints correctly, before any
JavaScript runs:

\`\`\`html
<html lang="en" data-theme="${rootMode}">
\`\`\`

Setting \`data-theme\` is a DOM mutation, so nothing re-renders on its own. Code
that reads resolved token values needs a \`MutationObserver\` on the attribute.`
    : modesReadme(state)
}

## Use the fonts (web)

This theme is set in ${familyList}. **\`theme.css\` names those families but does
not load them**. Add these to your document \`<head>\`:

\`\`\`html
${fontLinkTags(fonts)}
\`\`\`

Without them the theme's sizes, weights and leading render in whatever fallback
the browser picks. The result can look intentional, so it's easy to miss.

The tags are deliberately *not* an \`@import\` inside \`theme.css\`. An \`@import\` is
invisible to the browser's preload scanner, so the font would sit behind a second
round trip. It would also hard-code a CDN into your tokens, which makes
self-hosting a matter of editing generated output after every re-export.
\`fonts.ts\` carries the same list as data if you'd rather generate the tags at
build time, or self-host the files and ignore these entirely.
${
  synthesised.length > 0
    ? `
> **Note:** ${synthesised
        .map(
          (f) =>
            `${f.family} does not ship weight${f.missing.length > 1 ? "s" : ""} ${listPhrase(f.missing.map(String))}`,
        )
        .join(
          "; ",
        )}. The browser will synthesise ${synthesised.length > 1 ? "those" : "that"} rather than load a real face, which usually reads heavier and looser than the genuine cut.
`
    : ""
}
> **Watch the cascade:** any \`--type-font-*\` declaration in a stylesheet imported
> *after* \`theme.css\` silently overrides these families. Loading the font does not
> fix that. Check your import order first if the typeface still looks wrong.

## Use the icons (code)

The icon libraries are *optional* peer dependencies: \`@ui-organized/react\`
imports none of them itself, so you install the one you chose and register it.
That is what keeps the other two out of your install and your bundle.

\`\`\`sh
npm i ${pkg}
\`\`\`

\`\`\`tsx
import '@ui-organized/react/icons/${state.icons.library}'   // registers the icon set
import { IconProvider } from '@ui-organized/react'
import { iconConfig } from './icons'

<IconProvider {...iconConfig}>
  <App />
</IconProvider>
\`\`\`

Both lines are required. Without the subpath import \`<Icon>\` renders nothing and
logs how to fix it; without the package installed the import itself fails.

\`icons.ts\` imports nothing, so Svelte, Vue and Angular take the same file: spread
it into Svelte's \`<IconProvider>\`, bind its fields on Vue's (\`style\` is
\`icon-style\` there), or pass it to Angular's \`provideIconConfig(iconConfig)\`. Each
library has its own icon package; \`npx @ui-organized/cli theme\` names yours.

## Use in Figma

Import **theme.json** with the **UI Organized - Theme Import** plugin. It creates
(or updates) four variable collections, plus a fifth, **Icons**, when dynamic
stroke scaling is on:

- **Primitives**: the used global colors from \`primitive.color\`.
- **Semantic**: ${
    lightDark
      ? "\`color.light\` / \`color.dark\` as the collection's Light/Dark\n  modes"
      : "one Figma mode per combination of the modes the colors vary by"
  }; each color is a Figma **alias** pointing at a Primitive, so re-skinning
  the brand/neutral re-flows everything.
- **Scale**: spacing, radius, fixed dimensions and component dimensions,
  including the shared \`control-height\` (sm/md/lg) that keeps buttons, inputs and
  selects aligned.
- **Typography**: font families, weights, sizes and line-heights.
- **Icons** (stroke scaling only): each icon size with its optically-corrected
  stroke weight (Figma can't compute strokes the way the \`<Icon>\` component
  does at runtime, so the plugin materialises them).

${
  lightDark
    ? ""
    : `With this theme's modes, the collections get:

${figmaModeSummary(groupsOf(state))
  .map((line) => `- ${line}`)
  .join("\n")}

A Figma plan that allows fewer modes per collection imports the default
combination first and lists the modes it skipped; the plugin can also import
just the modes you pick.

`
}Re-running the import overwrites existing variables in place and adds new ones.
Icon library/style settings are otherwise metadata; apply them in code via
\`icons.ts\`.

The plugin's Export tab writes the variables back out as a \`theme.json\`. Loading
that into the Theme Builder restores the builder's settings, not individual
variables: it re-derives colors, spacing, radius and component sizes from those
settings, and tells you which values from the file it replaced. Keep the
exported file as your source if the Figma edits need to survive, and build it
with \`@ui-organized/react-vite\`, which reads its token values as they are.
`;
}
