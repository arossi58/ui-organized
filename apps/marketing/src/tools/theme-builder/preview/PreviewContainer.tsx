import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useShallow } from "zustand/react/shallow";
import { IconProvider } from "@ui-organized/react";
import { useBuilderStore } from "../state/themeState";
import { FALLBACK_FONTS, loadGoogleFont } from "../hooks/useGoogleFonts";
import { usePreviewProperties } from "./usePreviewProperties";
import { PREVIEW_ID, previewInverseCss } from "./previewInverseCss";
import { PreviewPortalContext } from "./previewPortal";
import { ExampleApp } from "./example-app/ExampleApp";
import { visionFilterValue } from "../../../docs/a11y/VisionFilters";
import styles from "./PreviewContainer.module.css";

/**
 * The themed surface. Whatever section the sidebar shows, this is always the
 * example app, so every edit lands on the same screens.
 *
 * @param vision  A vision simulation id from `VISION_SIMULATIONS`, or null.
 *                Filters the themed preview only, never the builder chrome.
 */
export function PreviewContainer({ vision = null }: { vision?: string | null }) {
  const icons = useBuilderStore((s) => s.icons);
  const previewStyle = usePreviewProperties();
  const colors = useBuilderStore(
    useShallow((s) => ({
      brandRamp: s.preview.brandRamp,
      neutralRamp: s.preview.neutralRamp,
      brandShade: s.preview.brandShade,
      colorOverrides: s.preview.colorOverrides,
      mode: s.preview.scheme,
    })),
  );
  // Inverse sections and data-theme islands inside the preview; see previewInverseCss.
  const toneCss = useMemo(() => previewInverseCss(colors), [colors]);
  // A pre-made or loaded theme names fonts nobody picked in the Type section,
  // which is what loads one. Only families Google serves: the name in a loaded
  // file is otherwise anyone's text.
  const fonts = useBuilderStore(
    useShallow((s) => ({
      heading: s.preview.headingFamily,
      headingWeights: s.preview.headingFontAvailable,
      body: s.preview.bodyFamily,
      bodyWeights: s.preview.bodyFontAvailable,
    })),
  );
  useEffect(() => {
    const load = (family: string, weights: number[]) => {
      if (FALLBACK_FONTS.some((f) => f.family === family)) loadGoogleFont(family, weights);
    };
    if (fonts.heading === fonts.body) {
      load(fonts.body, [...new Set([...fonts.headingWeights, ...fonts.bodyWeights])]);
    } else {
      load(fonts.heading, fonts.headingWeights);
      load(fonts.body, fonts.bodyWeights);
    }
  }, [fonts]);
  // State-backed callback ref so portaled overlays re-render once the themed
  // element is mounted and can be used as their portal container.
  const [themedEl, setThemedEl] = useState<HTMLDivElement | null>(null);

  return (
    <div className={styles.container}>
      <style>{toneCss}</style>
      <div
        ref={setThemedEl}
        id={PREVIEW_ID}
        className={styles.content}
        style={
          {
            ...previewStyle,
            colorScheme: colors.mode,
            filter: visionFilterValue(vision),
          } as CSSProperties
        }
      >
        <PreviewPortalContext.Provider value={themedEl}>
          <IconProvider
            library={icons.library}
            style={icons.style}
            strokeAdjustment={icons.strokeAdjustment}
            baseSize={icons.baseSize}
            baseStroke={icons.baseStroke}
          >
            <ExampleApp />
          </IconProvider>
        </PreviewPortalContext.Provider>
      </div>
    </div>
  );
}
