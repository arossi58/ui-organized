import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useBuilderStore } from "../state/themeState";
import { computeAllPreviewVars } from "../utils/semanticMapping";

// React's CSSProperties doesn't include CSS custom properties in its type, but
// React does apply them correctly at runtime. We use this intersection to avoid
// the `as CSSProperties` cast which could swallow the custom property keys.
type PreviewStyle = React.CSSProperties & Record<`--${string}`, string>;

/**
 * Computes all CSS custom properties for the preview container based on
 * the current builder state. Memoized so it only recomputes on actual changes.
 */
export function usePreviewProperties(): PreviewStyle {
  const {
    brandRamp,
    neutralRamp,
    brandShade,
    headingFamily,
    bodyFamily,
    headingWeights,
    bodyWeights,
    typeScaleSteps,
    leadingSteps,
    spacingScale,
    borderRadius,
    previewMode,
  } = useBuilderStore(
    // Only the fields the variables come from: a page switch in the example app
    // (or any other UI state) must not re-render the preview around it.
    useShallow((s) => ({
      brandRamp: s.brandRamp,
      neutralRamp: s.neutralRamp,
      brandShade: s.brandShade,
      headingFamily: s.headingFamily,
      bodyFamily: s.bodyFamily,
      headingWeights: s.headingWeights,
      bodyWeights: s.bodyWeights,
      typeScaleSteps: s.typeScaleSteps,
      leadingSteps: s.leadingSteps,
      spacingScale: s.spacingScale,
      borderRadius: s.borderRadius,
      previewMode: s.previewMode,
    })),
  );

  return useMemo(
    () =>
      computeAllPreviewVars({
        brandRamp,
        neutralRamp,
        brandShade,
        headingFamily,
        bodyFamily,
        headingWeights,
        bodyWeights,
        typeScaleSteps,
        leadingSteps,
        spacingScale,
        borderRadius,
        mode: previewMode,
      }) as PreviewStyle,
    [
      brandRamp,
      neutralRamp,
      brandShade,
      headingFamily,
      bodyFamily,
      headingWeights,
      bodyWeights,
      typeScaleSteps,
      leadingSteps,
      spacingScale,
      borderRadius,
      previewMode,
    ],
  );
}
