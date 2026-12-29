import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { useBuilderStore } from "../state/themeState";
import { computeAllPreviewVars } from "../utils/semanticMapping";

// React's CSSProperties doesn't include CSS custom properties in its type, but
// React does apply them correctly at runtime. We use this intersection to avoid
// the `as CSSProperties` cast which could swallow the custom property keys.
type PreviewStyle = React.CSSProperties & Record<`--${string}`, string>;

/**
 * Computes all CSS custom properties for the preview container from the theme
 * the preview shows: the combination of modes picked for it (`preview` in the
 * store), which need not be what the panels are editing. Memoized so it only
 * recomputes on actual changes.
 */
export function usePreviewProperties(): PreviewStyle {
  const {
    brandRamp,
    neutralRamp,
    brandShade,
    contrastStandard,
    headingFamily,
    bodyFamily,
    headingWeights,
    bodyWeights,
    typeScaleSteps,
    leadingSteps,
    spacingScale,
    borderRadius,
    controlShape,
    controlSize,
    popupRadius,
    borderWidth,
    shadowX,
    shadowY,
    shadowBlur,
    colorOverrides,
    previewMode,
    contrast,
  } = useBuilderStore(
    // Only the fields the variables come from: a page switch in the example app
    // (or any other UI state) must not re-render the preview around it.
    useShallow((s) => ({
      brandRamp: s.preview.brandRamp,
      neutralRamp: s.preview.neutralRamp,
      brandShade: s.preview.brandShade,
      contrastStandard: s.preview.contrastStandard,
      headingFamily: s.preview.headingFamily,
      bodyFamily: s.preview.bodyFamily,
      headingWeights: s.preview.headingWeights,
      bodyWeights: s.preview.bodyWeights,
      typeScaleSteps: s.preview.typeScaleSteps,
      leadingSteps: s.preview.leadingSteps,
      spacingScale: s.preview.spacingScale,
      borderRadius: s.preview.borderRadius,
      controlShape: s.preview.controlShape,
      controlSize: s.preview.controlSize,
      popupRadius: s.preview.popupRadius,
      borderWidth: s.preview.borderWidth,
      shadowX: s.preview.shadowX,
      shadowY: s.preview.shadowY,
      shadowBlur: s.preview.shadowBlur,
      colorOverrides: s.preview.colorOverrides[s.preview.scheme],
      previewMode: s.preview.scheme,
      contrast: s.preview.contrast,
    })),
  );

  return useMemo(
    () =>
      computeAllPreviewVars({
        brandRamp,
        neutralRamp,
        brandShade,
        contrastStandard,
        headingFamily,
        bodyFamily,
        headingWeights,
        bodyWeights,
        typeScaleSteps,
        leadingSteps,
        spacingScale,
        borderRadius,
        shape: {
          controlShape,
          controlSize,
          popupRadius,
          borderWidth,
          shadowX,
          shadowY,
          shadowBlur,
        },
        colorOverrides,
        mode: previewMode,
        contrast,
      }) as PreviewStyle,
    [
      brandRamp,
      neutralRamp,
      brandShade,
      contrastStandard,
      headingFamily,
      bodyFamily,
      headingWeights,
      bodyWeights,
      typeScaleSteps,
      leadingSteps,
      spacingScale,
      borderRadius,
      controlShape,
      controlSize,
      popupRadius,
      borderWidth,
      shadowX,
      shadowY,
      shadowBlur,
      colorOverrides,
      previewMode,
      contrast,
    ],
  );
}
