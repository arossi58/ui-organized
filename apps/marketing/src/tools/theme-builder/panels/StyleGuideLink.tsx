import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@ui-organized/react";
import { useBuilderStore, type StyleGuideSection } from "../state/themeState";
import styles from "./StyleGuideLink.module.css";

/**
 * Sends the example app to its Style guide page, scrolled to one section. The
 * sidebar only shows the inputs (a base size, a ratio); the resolved scales they
 * produce are drawn on that page, so each section links there.
 */
export function StyleGuideLink({
  section,
  children,
}: {
  section: StyleGuideSection;
  children: ReactNode;
}) {
  const showStyleGuide = useBuilderStore((s) => s.showStyleGuide);
  return (
    <Button
      className={styles.link}
      intent="link"
      size="sm"
      // A component, not a registered name: the builder lets you switch icon
      // library inside the preview, and its own chrome should not change with it.
      icon={ArrowRight}
      iconPosition="right"
      onClick={() => showStyleGuide(section)}
    >
      {children}
    </Button>
  );
}
