import { createElement, forwardRef, useId, useState, type ReactNode } from "react";
import { Accordion, Icon, SectionHeader, Tabs } from "@ui-organized/react";
import {
  blockFeatureTabsStyles,
  cx,
  featureTabsIndex,
  featureTabsValue,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { FeatureTabsItem, FeatureTabsProps } from "./FeatureTabs.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** The label, with the item's icon before it. */
function Label({ item }: { item: FeatureTabsItem }): ReactNode {
  return (
    <span className="block-feature-tabs__label">
      {item.icon != null && <Icon name={item.icon} size={20} />}
      {item.label}
    </span>
  );
}

/** The item's link, under its description. */
function Action({
  item,
  renderLink,
}: {
  item: FeatureTabsItem;
  renderLink: FeatureTabsProps["renderLink"];
}): ReactNode {
  if (item.action == null) return null;
  return (
    <div className="block-feature-tabs__action">
      {blockLink(item.action, renderLink, { intent: "link" })}
    </div>
  );
}

const Media = ({ media }: { media: ReactNode }) =>
  media != null ? <div className="block-feature-tabs__media">{media}</div> : null;

/**
 * A heading over a product's features, one at a time: a row of tabs over a
 * panel of text and media, or an accordion beside the open feature's media.
 *
 * In `tabs`, each panel's title is a heading one level below the section's.
 * In `accordion`, each trigger sits in a heading at that level instead, and
 * one item is always open, so the media column always has something to show.
 */
export const FeatureTabs = forwardRef<HTMLElement, FeatureTabsProps>(function FeatureTabs(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    variant = "tabs",
    mediaPosition = "end",
    align = "start",
    value,
    defaultValue,
    onValueChange,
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

  // The block takes and reports items' values; the Tabs and the Accordion
  // underneath are keyed by position (see blocks-core's feature-tabs.ts).
  const values = items.map(featureTabsValue);
  const [ownValue, setOwnValue] = useState(defaultValue);
  const selected = featureTabsIndex(values, value ?? ownValue);
  const select = (index: number) => {
    const next = values[index];
    if (next === undefined || index === selected) return;
    if (value === undefined) setOwnValue(next);
    onValueChange?.(next);
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockFeatureTabsStyles({ variant, mediaPosition, align }), className)}
    >
      <div className="block-feature-tabs__layout">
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
        {variant === "accordion" ? (
          <AccordionLayout
            items={items}
            selected={selected}
            select={select}
            level={itemLevel}
            renderLink={renderLink}
          />
        ) : (
          <Tabs
            className="block-feature-tabs__tabs"
            value={String(selected)}
            onValueChange={(next) => select(Number(next))}
            tabs={items.map((item, index) => ({
              value: String(index),
              label: <Label item={item} />,
              content: (
                <div className="block-feature-tabs__panel">
                  <div className="block-feature-tabs__text">
                    {item.title != null &&
                      createElement(
                        `h${itemLevel}`,
                        { className: "block-feature-tabs__title text-strong-heading-medium" },
                        item.title,
                      )}
                    {item.description != null && (
                      <p className="block-feature-tabs__description text-default-body-large">
                        {item.description}
                      </p>
                    )}
                    <Action item={item} renderLink={renderLink} />
                  </div>
                  <Media media={item.media} />
                </div>
              ),
            }))}
          />
        )}
      </div>
    </Section>
  );
});

function AccordionLayout({
  items,
  selected,
  select,
  level,
  renderLink,
}: {
  items: FeatureTabsItem[];
  selected: number;
  select: (index: number) => void;
  level: Level;
  renderLink: FeatureTabsProps["renderLink"];
}): ReactNode {
  const hasMedia = items.some((item) => item.media != null);
  return (
    <div className="block-feature-tabs__split">
      <Accordion
        className="block-feature-tabs__accordion"
        size="lg"
        multiple={false}
        // Accordion's triggers sit in headings of level 2 to 6: under a level 1
        // section with no title, they stay at 2.
        headingLevel={Math.max(level, 2) as 2 | 3 | 4 | 5 | 6}
        // Controlled, and never closed: closing the open item asks for no item
        // at all, which is ignored, so it stays open.
        value={selected === -1 ? [] : [String(selected)]}
        onValueChange={(open) => {
          const next = open[0];
          if (next !== undefined) select(Number(next));
        }}
        items={items.map((item, index) => ({
          value: String(index),
          title: <Label item={item} />,
          content: (
            <div className="block-feature-tabs__panel">
              {item.description != null && (
                <p className="block-feature-tabs__description text-default-body-medium">
                  {item.description}
                </p>
              )}
              <Action item={item} renderLink={renderLink} />
              <Media media={item.media} />
            </div>
          ),
        }))}
      />
      {hasMedia && (
        <div className="block-feature-tabs__aside">
          <Media key={selected} media={items[selected]?.media} />
        </div>
      )}
    </div>
  );
}
