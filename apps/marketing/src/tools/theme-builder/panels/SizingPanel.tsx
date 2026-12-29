import { Divider } from "@ui-organized/react";
import { AdvancedSizing } from "./AdvancedSizing";
import { BorderRadiusPanel } from "./BorderRadiusPanel";
import { SpacingPanel } from "./SpacingPanel";
import { StyleGuideLink } from "./StyleGuideLink";
import styles from "./SizingPanel.module.css";

/**
 * Combined "Sizing" controls — radius and spacing share a section. Each is a
 * self-contained, self-labelled sub-panel (its DS Range carries the heading);
 * this just stacks them with a divider so the single Sizing section covers both,
 * with the shape of controls, borders and shadows closed underneath.
 */
export function SizingPanel() {
  return (
    <div className={styles.panel}>
      <BorderRadiusPanel />
      <Divider spacing="none" />
      <SpacingPanel />
      <StyleGuideLink section="spacing">See both scales in the style guide</StyleGuideLink>
      <AdvancedSizing />
    </div>
  );
}
