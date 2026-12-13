import { forwardRef, Fragment, useId } from "react";
import { FeaturedIcon, internalGlyph as glyph, SectionHeader } from "@ui-organized/react";
import {
  blockStatusPageStyles,
  cx,
  STATUS_PAGE_ICONS,
  statusPageActionIntent,
  statusPageAlign,
  statusPageRole,
} from "@ui-organized/blocks-core";
import { blockLink, blockLinkKey } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { StatusPageProps } from "./StatusPage.types.js";

/**
 * A page that says one thing happened, or didn't: a page that wasn't found,
 * an error, a success, planned maintenance. An icon, an optional figure such
 * as "404", a title, a line of description and the ways out.
 *
 * EmptyState at the scale of a page. `status` picks the icon, its colour and
 * how the page is announced, and nothing about the copy. The title is an
 * `<h1>` unless told otherwise, since this is usually the whole page.
 */
export const StatusPage = forwardRef<HTMLElement, StatusPageProps>(function StatusPage(
  {
    status = "not-found",
    layout = "centered",
    align: alignProp,
    icon,
    code,
    eyebrow,
    title,
    description,
    actions,
    renderLink,
    media,
    headingLevel = 1,
    padding = "lg",
    className,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const align = statusPageAlign(layout, alignProp);
  const look = STATUS_PAGE_ICONS[status];

  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      {...props}
      role={statusPageRole(status) ?? props.role}
      padding={padding}
      className={cx(blockStatusPageStyles({ layout, status, align }), className)}
    >
      <div className="block-status-page__layout">
        <div className="block-status-page__body">
          <div className="block-status-page__icon">
            <FeaturedIcon icon={icon ?? glyph(look.glyph)} variant={look.color} size="xl" />
          </div>
          {code != null && (
            <p className="block-status-page__code text-strong-display-large" aria-hidden="true">
              {code}
            </p>
          )}
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            headingLevel={headingLevel}
          />
          {actions != null && actions.length > 0 && (
            <div className="block-status-page__actions">
              {actions.map((action, index) => (
                <Fragment key={blockLinkKey(action, index)}>
                  {blockLink(action, renderLink, {
                    intent: statusPageActionIntent(action, index),
                    size: "lg",
                  })}
                </Fragment>
              ))}
            </div>
          )}
          {children != null && <div className="block-status-page__content">{children}</div>}
        </div>
        {layout === "split" && media != null && (
          <div className="block-status-page__media">{media}</div>
        )}
      </div>
    </Section>
  );
});
