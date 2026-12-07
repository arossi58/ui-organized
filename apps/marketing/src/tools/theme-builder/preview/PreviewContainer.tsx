import { useMemo, useState, type CSSProperties } from "react";
import { useShallow } from "zustand/react/shallow";
import { IconProvider } from "@ui-organized/react";
import { useBuilderStore } from "../state/themeState";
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
      mode: s.preview.scheme,
    })),
  );
  // Inverse sections and data-theme islands inside the preview; see previewInverseCss.
  const toneCss = useMemo(() => previewInverseCss(colors), [colors]);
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
