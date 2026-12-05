import { createElement, forwardRef, type ReactNode } from "react";
import { blockFooterStyles, cx } from "@ui-organized/blocks-core";
import { blockLink, blockLinkKey } from "../../internal/link.js";
import type { BlockLink, RenderLink } from "../../types.js";
import { Section } from "../Section/Section.js";
import type { FooterProps } from "./Footer.types.js";

/**
 * The foot of a page: the brand, the site's links, and a legal row. The
 * `inline` variant puts them all on one row that wraps, for a small site.
 *
 * It renders a `<footer>`, which is the page's footer landmark when it isn't
 * inside an `<article>`, `<main>` or `<section>`. Its links are a nav named
 * "Footer", and in the `columns` variant each column's title is a heading, so
 * the columns can be jumped between.
 */
export const Footer = forwardRef<HTMLElement, FooterProps>(function Footer(
  {
    variant: variantProp,
    brand,
    tagline,
    newsletter,
    columns,
    links,
    social,
    legal,
    legalLinks,
    navLabel = "Footer",
    headingLevel = 2,
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  const variant = variantProp ?? (columns ? "columns" : "simple");
  const hasBrand = brand != null || tagline != null || newsletter != null;
  const nav =
    variant === "columns"
      ? columns != null &&
        columns.length > 0 && (
          <div className="block-footer__columns">
            {columns.map((column, index) => (
              <div
                key={column.id ?? (typeof column.title === "string" ? column.title : index)}
                className="block-footer__column"
              >
                {createElement(
                  `h${headingLevel}`,
                  { className: "block-footer__column-title text-strong-body-medium" },
                  column.title,
                )}
                <LinkList links={column.links} renderLink={renderLink} />
              </div>
            ))}
          </div>
        )
      : links != null &&
        links.length > 0 && (
          <LinkList links={links} renderLink={renderLink} className="block-footer__links" />
        );
  const hasBottom = legal != null || (legalLinks?.length ?? 0) > 0 || social != null;
  const legalParts = (
    <>
      {legal != null && <p className="block-footer__legal text-default-body-medium">{legal}</p>}
      {legalLinks != null && legalLinks.length > 0 && (
        <LinkList
          links={legalLinks}
          renderLink={renderLink}
          className="block-footer__legal-links"
        />
      )}
      {social != null && <div className="block-footer__social">{social}</div>}
    </>
  );

  if (variant === "inline") {
    // One row of the parts themselves, with no top and bottom rows to rule
    // apart. The tagline and newsletter belong to the stacked variants.
    return (
      <Section
        ref={ref}
        render={render ?? <footer />}
        {...props}
        className={cx(blockFooterStyles({ variant }), className)}
      >
        <div className="block-footer__layout">
          {brand != null && <div className="block-footer__logo">{brand}</div>}
          {nav && (
            <nav className="block-footer__nav" aria-label={navLabel}>
              {nav}
            </nav>
          )}
          {legalParts}
        </div>
      </Section>
    );
  }

  return (
    <Section
      ref={ref}
      render={render ?? <footer />}
      {...props}
      className={cx(blockFooterStyles({ variant }), className)}
    >
      <div className="block-footer__layout">
        {(hasBrand || nav) && (
          <div className="block-footer__top">
            {hasBrand && (
              <div className="block-footer__brand">
                {brand != null && <div className="block-footer__logo">{brand}</div>}
                {tagline != null && (
                  <p className="block-footer__tagline text-default-body-medium">{tagline}</p>
                )}
                {newsletter != null && <div className="block-footer__newsletter">{newsletter}</div>}
              </div>
            )}
            {nav && (
              <nav className="block-footer__nav" aria-label={navLabel}>
                {nav}
              </nav>
            )}
          </div>
        )}
        {hasBottom && <div className="block-footer__bottom">{legalParts}</div>}
      </div>
    </Section>
  );
});

function LinkList({
  links,
  renderLink,
  className,
}: {
  links: BlockLink[];
  renderLink: RenderLink | undefined;
  className?: string;
}): ReactNode {
  return (
    <ul className={cx("block-footer__list", className)}>
      {links.map((link, index) => (
        <li key={blockLinkKey(link, index)}>{blockLink(link, renderLink, { size: "sm" })}</li>
      ))}
    </ul>
  );
}
