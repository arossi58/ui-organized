import { createElement, forwardRef } from "react";
import { Avatar } from "@ui-organized/react";
import {
  blockLinkPageStyles,
  blockToneAttributes,
  cx,
  linkPageItemIntent,
  linkPageItemKey,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import type { LinkPageProps } from "./LinkPage.types.js";

/**
 * A "link in bio" page: an avatar, a name, a line, a stack of full-width
 * links and a row of social icons, in one narrow column.
 *
 * A whole small page rather than a band in one, so it is a `<div>` to render
 * as the page's `<main>`, and its name is the page's `<h1>`. The links are a
 * list in a navigation landmark; a social link drawn as an icon is named by
 * its label. The avatar is hidden from a screen reader, since the name is
 * beside it.
 */
export const LinkPage = forwardRef<HTMLElement, LinkPageProps>(function LinkPage(
  {
    name,
    avatar,
    description,
    links,
    socials,
    footer,
    tone = "default",
    fill = true,
    headingLevel = 1,
    linksLabel = "Links",
    socialsLabel = "Social profiles",
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  return renderHost(
    "div",
    render,
    {
      ...props,
      ...blockToneAttributes(tone),
      className: cx(blockLinkPageStyles({ tone, fill }), className),
      ref: ref as never,
    },
    <div className="block-link-page__inner">
      <header className="block-link-page__header">
        <Avatar
          className="block-link-page__avatar"
          aria-hidden="true"
          size="xl"
          name={name}
          src={avatar}
          alt=""
        />
        {createElement(
          `h${headingLevel}`,
          { className: "block-link-page__name text-strong-heading-medium" },
          name,
        )}
        {description != null && (
          <p className="block-link-page__description text-default-body-medium">{description}</p>
        )}
      </header>
      {links.length > 0 && (
        <nav className="block-link-page__nav" aria-label={linksLabel}>
          <ul className="block-link-page__links">
            {links.map(({ description: detail, icon, featured, ...link }) => (
              <li key={linkPageItemKey(link)} className="block-link-page__item">
                {blockLink(
                  {
                    ...link,
                    label: (
                      <span className="block-link-page__text">
                        <span className="block-link-page__label">{link.label}</span>
                        {detail != null && (
                          <span className="block-link-page__detail text-default-body-small">
                            {detail}
                          </span>
                        )}
                      </span>
                    ),
                  },
                  renderLink,
                  {
                    intent: linkPageItemIntent({ featured }),
                    size: "lg",
                    icon,
                    className: "block-link-page__link",
                  },
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
      {socials != null && socials.length > 0 && (
        <ul className="block-link-page__socials" aria-label={socialsLabel}>
          {socials.map(({ icon, ...link }) => (
            <li key={linkPageItemKey(link)}>
              {icon != null
                ? blockLink({ ...link, label: null }, renderLink, {
                    intent: "ghost",
                    size: "md",
                    icon,
                    "aria-label": link.label,
                  })
                : blockLink(link, renderLink)}
            </li>
          ))}
        </ul>
      )}
      {footer != null && (
        <div className="block-link-page__footer text-default-body-small">{footer}</div>
      )}
    </div>,
  );
});
