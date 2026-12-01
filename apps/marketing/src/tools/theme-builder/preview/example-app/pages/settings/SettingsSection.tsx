import type { ReactNode } from "react";
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  PageHeader,
  SectionHeader,
} from "@ui-organized/react";
import styles from "./settings.module.css";

/**
 * The frame every Settings page shares: the page's h1, then a readable column
 * of section cards.
 */
export function SettingsPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.root}>
      <PageHeader title={title} description={description} actions={actions} />
      {children}
    </div>
  );
}

/** One card of settings: an h2 with a line of context, the fields, and the actions that commit them. */
export function SettingsSection({
  title,
  description,
  actions,
  footer,
  footerNote,
  tone,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Beside the title: a status tag, or one small action. */
  actions?: ReactNode;
  /** Buttons at the end of the footer. */
  footer?: ReactNode;
  /** A status line at the start of the footer. */
  footerNote?: ReactNode;
  tone?: "danger";
  children?: ReactNode;
}) {
  const classes = [tone === "danger" ? styles.danger : null].filter(Boolean).join(" ") || undefined;
  return (
    <Card padding="lg" className={classes}>
      <CardHeader>
        <SectionHeader
          title={title}
          description={description}
          actions={actions}
          size="sm"
          headingLevel={2}
        />
      </CardHeader>
      {children != null && <CardBody className={styles.body}>{children}</CardBody>}
      {(footer != null || footerNote != null) && (
        <CardFooter className={styles.footer}>
          {footerNote != null && <p className={styles.footerNote}>{footerNote}</p>}
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}

/**
 * Reads a theme colour as the browser resolved it, for art that has to be an
 * image (a photo to crop, a file to upload) rather than CSS. Read at the moment
 * the art is made, so it always matches the live theme.
 */
export function readToken(el: Element | null, name: string): string {
  if (!el) return "currentColor";
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  return value || "currentColor";
}
