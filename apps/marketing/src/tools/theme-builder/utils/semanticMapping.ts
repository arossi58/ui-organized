/**
 * Preview CSS custom properties for the builder.
 *
 * Color tokens are resolved through @ui-organized/utils `resolveSemanticColors`, which is
 * the SINGLE source of truth — the same reference-based semantic map the shipped
 * library CSS is built from. We substitute the chosen brand and neutral families
 * and write every `--color-*` token as a final resolved hex (no var() chains),
 * so the preview is explicit and independent of CSS cascade order.
 *
 * Typography, spacing, radius, and component-token aliases are computed locally
 * (they are theme-independent and don't vary by light/dark mode).
 */

import {
  resolveSemanticColors,
  type ColorRamp,
  type ContrastStandard,
} from "@ui-organized/utils";
import { globalConstantVars } from "@ui-organized/tokens";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CSSVarMap = Record<string, string>;

// ─── Color vars ───────────────────────────────────────────────────────────────

/**
 * Resolve all semantic color custom properties for the chosen brand/neutral
 * families and mode. `brandShade` re-anchors the primary interactive color;
 * `contrast: "high"` resolves a high-contrast colour mode, and
 * `contrastStandard` decides what the contrast-derived roles are held to.
 */
export function computeColorVars(
  brandRamp: ColorRamp,
  neutralRamp: ColorRamp,
  brandShade: string,
  mode: "light" | "dark",
  contrast: "standard" | "high" = "standard",
  contrastStandard: ContrastStandard = "wcag",
): CSSVarMap {
  return resolveSemanticColors(mode, {
    brandRamp,
    neutralRamp,
    brandShade,
    contrast,
    contrastStandard,
  });
}

// ─── Typography vars ──────────────────────────────────────────────────────────

export function computeTypographyVars(
  headingFamily: string,
  bodyFamily: string,
  headingWeights: Record<string, number>,
  bodyWeights: Record<string, number>,
  typeScaleSteps: Record<string, number>,
  leadingSteps: Record<string, number>,
): CSSVarMap {
  const vars: CSSVarMap = {};

  vars["--type-font-heading"] = `'${headingFamily}', sans-serif`;
  vars["--type-font-body"]    = `'${bodyFamily}', sans-serif`;

  vars["--type-weight-heading-default"]  = String(headingWeights.default  ?? 400);
  vars["--type-weight-heading-emphasis"]   = String(headingWeights.emphasis ?? 500);
  vars["--type-weight-heading-strong"] = String(headingWeights.strong   ?? 600);
  vars["--type-weight-heading-heavy"]     = String(headingWeights.heavy    ?? 700);

  vars["--type-weight-body-default"]  = String(bodyWeights.default  ?? 400);
  vars["--type-weight-body-emphasis"]   = String(bodyWeights.emphasis ?? 500);
  vars["--type-weight-body-strong"] = String(bodyWeights.strong   ?? 600);
  vars["--type-weight-body-heavy"]     = String(bodyWeights.heavy    ?? 700);

  for (const [stepName, px] of Object.entries(typeScaleSteps)) {
    vars[`--type-size-${stepName}`] = `${px}px`;
    // Leadings are resolved per-step upstream (canonical design-system values in
    // "system" mode, or size × uniform multiplier in "custom" mode).
    vars[`--type-leading-${stepName}`] = `${leadingSteps[stepName] ?? px}px`;
  }

  return vars;
}

// ─── Spacing vars ─────────────────────────────────────────────────────────────

export function computeSpacingVars(spacingScale: Record<string, number>): CSSVarMap {
  const vars: CSSVarMap = {};
  for (const [step, px] of Object.entries(spacingScale)) {
    vars[`--spacing-${step}`] = `${px}px`;
  }
  return vars;
}

// ─── Radius vars ─────────────────────────────────────────────────────────────

export function computeRadiusVars(borderRadius: Record<string, number>): CSSVarMap {
  const vars: CSSVarMap = {};
  for (const [key, px] of Object.entries(borderRadius)) {
    const val = px >= 9999 ? "9999px" : `${px}px`;
    // State keys are `radius-01…`; the design-system var is `--border-radius-01`
    // (the redundant `radius-` prefix was removed), so strip it when emitting.
    vars[`--border-radius-${key.replace(/^radius-/, "")}`] = val;
  }
  return vars;
}

// ─── Component token aliases ──────────────────────────────────────────────────

/**
 * Compute component-level token aliases that reference spacing and radius values.
 * These match the component-tokens definitions and what component CSS files
 * reference directly (e.g. var(--radius-interactive), var(--Button-Small-vertical)).
 */
export function computeComponentTokenVars(
  borderRadius: Record<string, number>,
  spacingScale: Record<string, number>,
): CSSVarMap {
  const vars: CSSVarMap = {};

  // Radius aliases
  const r = (key: string): string => {
    const px = borderRadius[key];
    return px !== undefined ? (px >= 9999 ? "9999px" : `${px}px`) : "0px";
  };
  vars["--radius-interactive"] = r("radius-04");
  vars["--radius-checkbox"]    = r("radius-02");
  vars["--radius-status"]      = "9999px";

  // Button spacing aliases (Desktop values)
  const sp = (key: string): string => {
    const px = spacingScale[key];
    return px !== undefined ? `${px}px` : "0px";
  };
  vars["--Button-Small-horizontal"]  = sp("space-02");
  vars["--Button-Small-vertical"]    = sp("space-005");
  vars["--Button-Medium-horizontal"] = sp("space-03");
  vars["--Button-Medium-vertical"]   = sp("space-01");
  vars["--Button-Large-horizontal"]  = sp("space-04");
  vars["--Button-Large-vertical"]    = sp("space-02");
  vars["--Button-Large-square"]      = sp("space-025");

  return vars;
}

// ─── Control height vars ──────────────────────────────────────────────────────

/**
 * Shared interactive-control height per size (`--control-height-{sm,md,lg}`) —
 * applied to buttons, inputs, selects, etc. so every control of a size variant
 * is the same height regardless of content. Mirrors the design system's
 * `control.json` token: body-large line height + 2× the size's vertical padding.
 * The 1px border is NOT added — it draws inside the box (border-box), matching a
 * Figma auto-layout frame where the stroke overlays the frame without enlarging
 * it. Emitted as a resolved px (Figma sizing variables are numbers).
 */
export function computeControlHeightVars(
  leadingSteps: Record<string, number>,
  spacingScale: Record<string, number>,
): CSSVarMap {
  const leading = leadingSteps["body-large"] ?? 24;
  const sp = (key: string): number => spacingScale[key] ?? 0;
  const h = (verticalKey: string): string =>
    `${Math.round((leading + 2 * sp(verticalKey)) * 100) / 100}px`;
  return {
    "--control-height-sm": h("space-005"),
    "--control-height-md": h("space-01"),
    "--control-height-lg": h("space-02"),
  };
}

// ─── Global layout constants ──────────────────────────────────────────────────

/**
 * `--dimension-*` and `--z-index-*` — the tokens the builder does not expose as
 * controls because no theme has a reason to change them, but which the component
 * CSS still reads (`--dimension-06` is the sidebar rail; `--z-index-*` is the
 * whole portalled-overlay stack).
 *
 * They must ship in the export anyway. Leaving them out produced exactly the
 * failure that made this function exist: a green build, a clean console, a
 * sidebar silently shrunk to fit its content, and every popover, dialog, tooltip
 * and toast stacking on DOM order alone. Values come from `@ui-organized/tokens`
 * so they can never drift from the library that consumes them.
 */
export function computeGlobalConstantVars(): CSSVarMap {
  return globalConstantVars();
}

// ─── Combined ─────────────────────────────────────────────────────────────────

export function computeAllPreviewVars(params: {
  brandRamp: ColorRamp;
  neutralRamp: ColorRamp;
  brandShade: string;
  contrastStandard: ContrastStandard;
  headingFamily: string;
  bodyFamily: string;
  headingWeights: Record<string, number>;
  bodyWeights: Record<string, number>;
  typeScaleSteps: Record<string, number>;
  leadingSteps: Record<string, number>;
  spacingScale: Record<string, number>;
  borderRadius: Record<string, number>;
  mode: "light" | "dark";
  contrast?: "standard" | "high";
}): CSSVarMap {
  return {
    ...computeColorVars(
      params.brandRamp,
      params.neutralRamp,
      params.brandShade,
      params.mode,
      params.contrast,
      params.contrastStandard,
    ),
    ...computeTypographyVars(
      params.headingFamily,
      params.bodyFamily,
      params.headingWeights,
      params.bodyWeights,
      params.typeScaleSteps,
      params.leadingSteps,
    ),
    ...computeSpacingVars(params.spacingScale),
    ...computeRadiusVars(params.borderRadius),
    ...computeComponentTokenVars(params.borderRadius, params.spacingScale),
    ...computeControlHeightVars(params.leadingSteps, params.spacingScale),
    ...computeGlobalConstantVars(),
  };
}
