import { Divider } from "@ui-organized/react";
import { BorderRadiusPanel } from "./BorderRadiusPanel";
import { SpacingPanel } from "./SpacingPanel";
import { StyleGuideLink } from "./StyleGuideLink";
import { OverrideMark } from "./ScopeBar";
import styles from "./SizingPanel.module.css";

/**
 * Combined "Sizing" controls — radius and spacing share a section. Each is a
 * self-contained, self-labelled sub-panel (its DS Range carries the heading);
 * this just stacks them with a divider so the single Sizing section covers both.
 */
export function SizingPanel() {
  return (
    <div className={styles.panel}>
      <OverrideMark keys={["radiusBase"]} what="radius" />
      <BorderRadiusPanel />
      <Divider spacing="none" />
      <OverrideMark keys={["spacingBaseUnit"]} what="spacing" />
      <SpacingPanel />
      <StyleGuideLink section="spacing">See both scales in the style guide</StyleGuideLink>
    </div>
  );
}
