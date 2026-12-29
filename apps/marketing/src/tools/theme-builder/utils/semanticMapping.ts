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
import {
  ADVANCED_DEFAULTS,
  type AdvancedInputKey,
  type BuilderInputs,
} from "@ui-organized/tokens/theme-document";

// ─── Types ────────────────────────────────────────────────────────────────────

export type CSSVarMap = Record<string, string>;

/** The advanced settings the component tokens come from: everything but the colours. */
export type ShapeInputs = Required<
  Pick<BuilderInputs, Exclude<AdvancedInputKey, "colorOverrides">>
>;

// ─── Color vars ───────────────────────────────────────────────────────────────

/**
 * Resolve all semantic color custom properties for the chosen brand/neutral
 * families and mode. `brandShade` re-anchors the primary interactive color;
 * `contrast: "high"` resolves a high-contrast colour mode, and
 * `contrastStandard` decides what the contrast-derived roles are held to.
 * `overrides` are the mode's hand-picked colours.
 */
export function computeColorVars(
  brandRamp: ColorRamp,
  neutralRamp: ColorRamp,
  brandShade: string,
  mode: "light" | "dark",
  contrast: "standard" | "high" = "standard",
  contrastStandard: ContrastStandard = "wcag",
  overrides?: Record<string, string>,
): CSSVarMap {
  return resolveSemanticColors(mode, {
    brandRamp,
    neutralRamp,
    brandShade,
    contrast,
    contrastStandard,
    overrides,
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

/** The spacing steps a control's padding takes, `[vertical, horizontal]`, by size setting. */
const CONTROL_PADDING: Record<
  ShapeInputs["controlSize"],
  Record<"Small" | "Medium" | "Large", readonly [string | null, string]>
> = {
  // Small has no vertical padding here, so it is its line height: 24px, the
  // least a target may be (WCAG 2.5.8).
  compact: {
    Small: [null, "space-015"],
    Medium: ["space-005", "space-02"],
    Large: ["space-01", "space-03"],
  },
  default: {
    Small: ["space-005", "space-02"],
    Medium: ["space-01", "space-03"],
    Large: ["space-02", "space-04"],
  },
  comfortable: {
    Small: ["space-01", "space-03"],
    Medium: ["space-015", "space-04"],
    Large: ["space-025", "space-05"],
  },
};

const radiusPx = (px: number | undefined): string =>
  px === undefined ? "0px" : px >= 9999 ? "9999px" : `${px}px`;

/**
 * The popup radius `auto` stands for: the corners controls have, except that a
 * menu can't be a pill, so pill controls get a rounder box instead.
 */
export function autoPopupRadius(
  shape: ShapeInputs["controlShape"],
  borderRadius: Record<string, number>,
): number {
  if (shape === "square") return 0;
  return borderRadius[shape === "pill" ? "radius-05" : "radius-04"] ?? 0;
}

/**
 * Compute component-level token aliases that reference spacing and radius values.
 * These match the component-tokens definitions and what component CSS files
 * reference directly (e.g. var(--radius-interactive), var(--Button-Small-vertical)).
 */
export function computeComponentTokenVars(
  borderRadius: Record<string, number>,
  spacingScale: Record<string, number>,
  shape: ShapeInputs = ADVANCED_DEFAULTS,
): CSSVarMap {
  const vars: CSSVarMap = {};
  const { controlShape, controlSize, popupRadius } = shape;
  const square = controlShape === "square";

  // Radius aliases. A checkbox stays a rounded square under pill controls: a
  // round one would read as a radio button.
  vars["--radius-interactive"] =
    controlShape === "pill" ? "9999px" : square ? "0px" : radiusPx(borderRadius["radius-04"]);
  vars["--radius-popup"] = radiusPx(
    popupRadius === "auto" ? autoPopupRadius(controlShape, borderRadius) : popupRadius,
  );
  vars["--radius-checkbox"] = square ? "0px" : radiusPx(borderRadius["radius-02"]);
  vars["--radius-status"] = square ? "0px" : "9999px";

  // Button spacing aliases (Desktop values)
  const sp = (key: string): string => {
    const px = spacingScale[key];
    return px !== undefined ? `${px}px` : "0px";
  };
  for (const [size, [vertical, horizontal]] of Object.entries(CONTROL_PADDING[controlSize])) {
    vars[`--Button-${size}-horizontal`] = sp(horizontal);
    vars[`--Button-${size}-vertical`] = vertical ? sp(vertical) : "0px";
  }
  vars["--Button-Large-square"] = sp("space-025");

  vars["--border-width"] = `${shape.borderWidth}px`;
  vars["--shadow-x"] = `${shape.shadowX}px`;
  vars["--shadow-y"] = `${shape.shadowY}px`;
  vars["--shadow-blur"] = `${shape.shadowBlur}px`;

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
  controlSize: ShapeInputs["controlSize"] = "default",
): CSSVarMap {
  const leading = leadingSteps["body-large"] ?? 24;
  const padding = CONTROL_PADDING[controlSize];
  const h = (size: keyof typeof padding): string => {
    const vertical = padding[size][0];
    return `${Math.round((leading + 2 * (vertical ? (spacingScale[vertical] ?? 0) : 0)) * 100) / 100}px`;
  };
  return {
    "--control-height-sm": h("Small"),
    "--control-height-md": h("Medium"),
    "--control-height-lg": h("Large"),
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
  shape?: ShapeInputs;
  colorOverrides?: Record<string, string>;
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
      params.colorOverrides,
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
    ...computeComponentTokenVars(params.borderRadius, params.spacingScale, params.shape),
    ...computeControlHeightVars(
      params.leadingSteps,
      params.spacingScale,
      params.shape?.controlSize,
    ),
    ...computeGlobalConstantVars(),
  };
}
