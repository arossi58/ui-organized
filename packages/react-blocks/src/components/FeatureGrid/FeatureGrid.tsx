import { createElement, forwardRef, useId, type ReactNode } from "react";
import { Card, FeaturedIcon, SectionHeader } from "@ui-organized/react";
import {
  blockFeatureGridStyles,
  blockGridStyles,
  cx,
  featureSpanClass,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { FeatureGridProps, FeatureItem } from "./FeatureGrid.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A heading over a grid of features: plain text, cards, or a bento of cards
 * of different sizes.
 *
 * The features are a list, so a screen reader announces how many there are,
 * and each title is a heading one level below the section's.
 */
export const FeatureGrid = forwardRef<HTMLElement, FeatureGridProps>(function FeatureGrid(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    columns = 3,
    variant = "plain",
    align = "start",
    footer,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  // One level under the section's title, or the section's own level without one.
  const itemLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;
  const carded = variant !== "plain";

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockFeatureGridStyles({ variant, align }), className)}
    >
      <div className="block-feature-grid__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        <ul
          className={cx(
            blockGridStyles({ columns, gap: carded ? "md" : "lg" }),
            "block-feature-grid__list",
          )}
        >
          {items.map((item, index) => {
            const content = (
              <>
                {item.media != null && <div className="block-feature__media">{item.media}</div>}
                <FeatureBody item={item} level={itemLevel} renderLink={renderLink} />
              </>
            );
            return (
              <li
                key={item.id ?? (typeof item.title === "string" ? item.title : index)}
                className={cx(
                  "block-feature",
                  variant === "bento" && featureSpanClass(item.span, columns),
                )}
              >
                {carded ? (
                  <Card padding="none" className="block-feature__card">
                    {content}
                  </Card>
                ) : (
                  content
                )}
              </li>
            );
          })}
        </ul>
        {footer != null && <div className="block-feature-grid__footer">{footer}</div>}
      </div>
    </Section>
  );
});

function FeatureBody({
  item,
  level,
  renderLink,
}: {
  item: FeatureItem;
  level: Level;
  renderLink: FeatureGridProps["renderLink"];
}): ReactNode {
  return (
    <div className="block-feature__body">
      {item.icon != null && (
        <div className="block-feature__icon">
          <FeaturedIcon icon={item.icon} size="lg" />
        </div>
      )}
      {createElement(
        `h${level}`,
        { className: "block-feature__title text-strong-heading-small" },
        item.title,
      )}
      {item.description != null && (
        <p className="block-feature__description text-default-body-medium">{item.description}</p>
      )}
      {item.action != null && (
        <div className="block-feature__action">
          {blockLink(item.action, renderLink, { intent: "link" })}
        </div>
      )}
    </div>
  );
}
