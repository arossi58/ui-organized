import type { ReactNode } from "react";
import { SectionHeader } from "@ui-organized/react";
import { Prose, Section } from "@ui-organized/react-blocks";
import { useDocumentMeta } from "../hooks/useDocumentMeta";
import "../components/gradient/dot-grid.css";
import "./legal-page.css";

/**
 * Shared chrome for the site's legal pages (Privacy Policy, Terms of Service,
 * Cookie Policy). Mirrors the About route: the persistent nav stays in flow at
 * the top, then a centred reading column sits on the same flat cream surface +
 * dot lattice as the rest of the site.
 *
 * The stage is the blocks' Section (tone="none", so the lattice shows through)
 * rendered as the page's `<main>`, and the document's heading is a
 * SectionHeader with an h1. Pages pass their body as children, plain semantic
 * markup without per-element class names, and the blocks' Prose (as the
 * `<article>`) sets its headings, paragraphs, lists and links. `.legal-prose`
 * fits Prose to the page's own type (see legal-page.css).
 */
export function LegalPage({
  eyebrow = "Legal",
  title,
  updated,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  /** Human-readable "last updated" date, e.g. "12 July 2026". */
  updated: string;
  /** Meta description for this policy; the title is derived from `title`. */
  description?: string;
  children: ReactNode;
}) {
  useDocumentMeta({ title: `${title} — UI Organized`, description });

  return (
    <div className="legal-page">
      {/* Same flat-surface dot lattice the other routes sit on. */}
      <div className="legal-page__dots dot-grid" aria-hidden="true" />

      <Section
        tone="none"
        width="sm"
        padding="sm"
        render={<main />}
        id="main"
        className="legal-page__stage"
      >
        <Prose render={<article />} className="legal-prose">
          <SectionHeader
            className="legal-prose__header"
            headingLevel={1}
            eyebrow={eyebrow}
            title={title}
            description={<>Last updated {updated}</>}
          />
          {children}
        </Prose>
      </Section>
    </div>
  );
}
