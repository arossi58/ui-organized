import { useEffect, useRef, useState } from "react";
import { useBuilderStore, type ActivePanel } from "./state/themeState";
import { ColorPanel } from "./panels/ColorPanel";
import { TypographyPanel } from "./panels/TypographyPanel";
import { SizingPanel } from "./panels/SizingPanel";
import { IconsPanel } from "./panels/IconsPanel";
import { ExportPanel } from "./panels/ExportPanel";
import { ThemesPage } from "./panels/ThemesPage";
import { ThemeHeader, ThemesPageHeader } from "./panels/ThemeHeader";
import { PreviewContainer } from "./preview/PreviewContainer";
import { VisionFilterDefs, VisionFilterMenu } from "../../docs/a11y/VisionFilters";
import "./builder.css";
import styles from "./ThemeBuilder.module.css";

function PanelContent({ active }: { active: ActivePanel }) {
  switch (active) {
    case "color":      return <ColorPanel />;
    case "typography": return <TypographyPanel />;
    case "sizing":     return <SizingPanel />;
    case "icons":      return <IconsPanel />;
    case "export":     return <ExportPanel />;
    case "modes":      return <ThemesPage />;
  }
}

export default function ThemeBuilder() {
  const activePanel = useBuilderStore((s) => s.activePanel);
  const setActivePanel = useBuilderStore((s) => s.setActivePanel);
  const [vision, setVision] = useState<string | null>(null);
  // The Themes page is a page of its own in the sidebar. Back returns to the
  // section it was opened from, however it was opened.
  const onThemes = activePanel === "modes";
  const lastSection = useRef<ActivePanel>("color");
  useEffect(() => {
    if (!onThemes) lastSection.current = activePanel;
  }, [activePanel, onThemes]);

  return (
    <div className={`${styles.layout} theme-builder-tool`}>
      {/* One sidebar of controls; the segmented control picks which group shows.
          The preview beside it never changes with the section: it is always the
          example app, so every edit lands on the same realistic screens. */}
      <aside className={styles.controls} aria-label="Theme controls">
        {onThemes ? (
          <ThemesPageHeader onBack={() => setActivePanel(lastSection.current)} />
        ) : (
          <ThemeHeader />
        )}

        <div className={`${styles.panelContent} ${onThemes ? styles.themesContent : ""}`}>
          <PanelContent active={activePanel} />
        </div>

        {/* How the preview is drawn, not what the theme is, so it sits apart
            from the sections and stays put while they change. What it shows
            is picked in the header. */}
        <div className={styles.controlsFooter}>
          <VisionFilterMenu className={styles.visionMenu} value={vision} onChange={setVision} />
        </div>
      </aside>

      {/* A section, not <main>: the tools page already has one, and so does the
          example app's AppShell inside this. */}
      <section className={styles.preview} aria-label="Theme preview">
        <PreviewContainer vision={vision} />
      </section>
      <VisionFilterDefs />
    </div>
  );
}
