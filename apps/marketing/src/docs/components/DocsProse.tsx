/**
 * Prose primitives. Every docs page — the Introduction, both Foundations pages,
 * and the component views — gets its heading rhythm, measure and link styling
 * from here, so nothing needs page-specific typography CSS.
 */
import type { ReactNode } from "react";
import { Prose } from "@ui-organized/react-blocks";
import styles from "./content.module.css";

/**
 * Wraps long-form copy: measure, list styling, inline `code`, links. The root
 * is the blocks' Prose, which sets the colour, size and line height. A docs
 * page is sections, previews and tables more than running text, so the page
 * sits in one flow element inside it: Prose's spacing between its children
 * would restyle every section, and the docs' own rules in `styles.prose` set
 * the text wherever it is.
 */
export function DocsProse({ children }: { children: ReactNode }) {
  return (
    <Prose className={styles.prose}>
      <div>{children}</div>
    </Prose>
  );
}

interface DocsSectionProps {
  title: string;
  /** Anchor id — defaults to a slug of the title so headings are linkable. */
  id?: string;
  /** One-line explanation under the heading. */
  subtitle?: ReactNode;
  /** Right-aligned controls on the heading row (badges, toggles, copy). */
  aside?: ReactNode;
  children: ReactNode;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function DocsSection({ title, id, subtitle, aside, children }: DocsSectionProps) {
  return (
    <section className={styles.section} id={id ?? slugify(title)}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {aside}
      </div>
      {subtitle && <p className={styles.sectionSub}>{subtitle}</p>}
      {children}
    </section>
  );
}
