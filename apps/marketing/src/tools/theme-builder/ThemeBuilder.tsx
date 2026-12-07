import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { SegmentedControl, Select } from "@ui-organized/react";
import {
  COLOR_GROUP_ID,
  canonicalGroups,
  type ModeGroup,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore, type ActivePanel } from "./state/themeState";
import { ColorPanel } from "./panels/ColorPanel";
import { TypographyPanel } from "./panels/TypographyPanel";
import { SizingPanel } from "./panels/SizingPanel";
import { IconsPanel } from "./panels/IconsPanel";
import { ExportPanel } from "./panels/ExportPanel";
import { ModesPanel } from "./panels/ModesPanel";
import { ScopeBar } from "./panels/ScopeBar";
import { useModesUi } from "./modesUi";
import { PreviewContainer } from "./preview/PreviewContainer";
import { VisionFilterDefs, VisionFilterMenu } from "../../docs/a11y/VisionFilters";
import "./builder.css";
import styles from "./ThemeBuilder.module.css";

const SECTIONS: { value: ActivePanel; label: string }[] = [
  { value: "color",      label: "Color" },
  { value: "typography", label: "Type" },
  { value: "sizing",     label: "Sizing" },
  { value: "icons",      label: "Icons" },
  { value: "export",     label: "Export" },
];

function PanelContent({ active }: { active: ActivePanel }) {
  switch (active) {
    case "color":      return <ColorPanel />;
    case "typography": return <TypographyPanel />;
    case "sizing":     return <SizingPanel />;
    case "icons":      return <IconsPanel />;
    case "export":     return <ExportPanel />;
    case "modes":      return <ModesPanel />;
  }
}

/** Light/Dark control that drives the live preview's render mode. */
function PreviewModeSwitch() {
  const previewMode = useBuilderStore((s) => s.previewMode);
  const setPreviewMode = useBuilderStore((s) => s.setPreviewMode);

  return (
    <SegmentedControl
      size="sm"
      aria-label="Preview color mode"
      items={[
        // Components, not registered names: the builder lets you switch icon
        // library, and this control should not change with it.
        { value: "light", label: "Light", icon: Sun },
        { value: "dark", label: "Dark", icon: Moon },
      ]}
      value={previewMode}
      onValueChange={(v) => setPreviewMode(v as "light" | "dark")}
    />
  );
}

/** Whether a colour group is just Light and Dark, which the Sun/Moon switch covers. */
function isLightDarkGroup(group: ModeGroup): boolean {
  return (
    group.modes.length === 2 &&
    group.modes.every((m) => (m.contrast ?? "standard") === "standard") &&
    group.modes.some((m) => m.scheme === "light") &&
    group.modes.some((m) => m.scheme === "dark")
  );
}

/**
 * The combination the preview shows: a picker per group. Light and Dark keep
 * their Sun/Moon switch; any other set of modes gets a menu.
 */
function PreviewModes() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const previewSelection = useBuilderStore((s) => s.previewSelection);
  const setPreviewSelection = useBuilderStore((s) => s.setPreviewSelection);
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);

  return (
    <div className={styles.previewModes} ref={setPortalEl}>
      {canonicalGroups(modeGroups).map((group) =>
        group.id === COLOR_GROUP_ID && isLightDarkGroup(group) ? (
          <PreviewModeSwitch key={group.id} />
        ) : (
          <Select
            key={group.id}
            size="sm"
            variant="ghost"
            label={`Preview ${group.name}`}
            value={previewSelection[group.id] ?? group.default}
            options={group.modes.map((m) => ({ value: m.id, label: m.name }))}
            portalContainer={portalEl}
            onValueChange={(v) => setPreviewSelection({ [group.id]: v })}
          />
        ),
      )}
    </div>
  );
}

export default function ThemeBuilder() {
  const activePanel = useBuilderStore((s) => s.activePanel);
  const setActivePanel = useBuilderStore((s) => s.setActivePanel);
  const [vision, setVision] = useState<string | null>(null);
  const modesUi = useModesUi();

  // Without mode controls there is no Modes section to stay on.
  useEffect(() => {
    if (!modesUi && activePanel === "modes") setActivePanel("color");
  }, [modesUi, activePanel, setActivePanel]);

  return (
    <div className={`${styles.layout} theme-builder-tool`}>
      {/* One sidebar of controls; the segmented control picks which group shows.
          The preview beside it never changes with the section: it is always the
          example app, so every edit lands on the same realistic screens. */}
      <aside className={styles.controls} aria-label="Theme controls">
        <div className={styles.controlsHeader}>
          <SegmentedControl
            className={styles.sectionSwitch}
            size="sm"
            aria-label="Theme section"
            items={SECTIONS}
            value={activePanel}
            onValueChange={(v) => setActivePanel(v as ActivePanel)}
          />
        </div>

        {modesUi && <ScopeBar />}

        <div className={styles.panelContent}>
          <PanelContent active={activePanel} />
        </div>

        {/* How the preview is drawn, not what the theme is, so it sits apart
            from the sections and stays put while they change. */}
        <div className={styles.controlsFooter}>
          <VisionFilterMenu className={styles.visionMenu} value={vision} onChange={setVision} />
          {modesUi ? <PreviewModes /> : <PreviewModeSwitch />}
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
