import { createElement, forwardRef, useEffect, useId, useRef } from "react";
import { FeaturedIcon, SectionHeader } from "@ui-organized/react";
import { blockTimelineStyles, cx, observeTimelineReveal } from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { TimelineItem, TimelineProps } from "./Timeline.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

const key = (item: TimelineItem, index: number) =>
  item.id ?? (typeof item.title === "string" ? item.title : String(index));

/**
 * A heading over what happened when: an ordered list of dated entries along a
 * line, down the page or across it.
 *
 * Each entry's date is a `<time>`, machine-readable when given a `dateTime`,
 * and its title a heading one level below the section's. A horizontal
 * timeline that runs past the column's edge scrolls sideways in a group a
 * keyboard can focus. With `reveal`, entries fade in as they scroll into view,
 * but only once the page's script has run, never one already on screen, and
 * never for a reader who prefers reduced motion.
 */
export const Timeline = forwardRef<HTMLElement, TimelineProps>(function Timeline(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    items,
    orientation = "vertical",
    alternate = false,
    reveal = false,
    align = "start",
    label = "Timeline",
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

  // Hidden only after mount, so the server's markup and the first render show
  // every entry. Rerun when the entries change, so a new one is watched too;
  // what was seen stays seen.
  const listRef = useRef<HTMLOListElement>(null);
  const entries = items.map(key).join("\u0000");
  useEffect(() => {
    if (!reveal || !listRef.current) return;
    return observeTimelineReveal(listRef.current);
  }, [reveal, entries]);

  const list = (
    <ol ref={listRef} className="block-timeline__list">
      {items.map((item, index) => (
        <li key={key(item, index)} className="block-timeline__entry">
          <div className="block-timeline__marker">
            {item.icon != null ? (
              <FeaturedIcon icon={item.icon} size="sm" />
            ) : (
              <span className="block-timeline__dot" />
            )}
          </div>
          <div className="block-timeline__body">
            <time
              className="block-timeline__date text-emphasis-body-small"
              dateTime={item.dateTime}
            >
              {item.date}
            </time>
            {createElement(
              `h${itemLevel}`,
              { className: "block-timeline__title text-strong-heading-small" },
              item.title,
            )}
            {item.description != null && (
              <p className="block-timeline__description text-default-body-medium">
                {item.description}
              </p>
            )}
            {item.media != null && <div className="block-timeline__media">{item.media}</div>}
          </div>
        </li>
      ))}
    </ol>
  );

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockTimelineStyles({ orientation, alternate, align }), className)}
    >
      <div className="block-timeline__layout">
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
        {orientation === "horizontal" ? (
          // Focusable, so a keyboard can scroll a row wider than the column
          // (axe's scrollable-region-focusable). A group, not a region: the
          // section is already a region of the same name.
          <div
            className="block-timeline__scroller"
            role="group"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            aria-labelledby={hasTitle ? titleId : undefined}
            aria-label={hasTitle ? undefined : label}
          >
            {list}
          </div>
        ) : (
          list
        )}
      </div>
    </Section>
  );
});
