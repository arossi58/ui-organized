import { useState, type CSSProperties } from "react";
import { IconProvider } from "@ui-organized/react";
import { useBuilderStore } from "../state/themeState";
import { usePreviewProperties } from "./usePreviewProperties";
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
  // State-backed callback ref so portaled overlays re-render once the themed
  // element is mounted and can be used as their portal container.
  const [themedEl, setThemedEl] = useState<HTMLDivElement | null>(null);

  return (
    <div className={styles.container}>
      <div
        ref={setThemedEl}
        className={styles.content}
        style={{ ...previewStyle, filter: visionFilterValue(vision) } as CSSProperties}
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
