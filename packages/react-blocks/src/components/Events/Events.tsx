import { createElement, forwardRef, useId, type ReactNode } from "react";
import { Card, SectionHeader, Tag } from "@ui-organized/react";
import {
  blockEventsStyles,
  blockGridStyles,
  cx,
  eventKey,
  eventsColumns,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type { EventItem, EventsProps } from "./Events.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * The day over the month, for the eye. Hidden from a screen reader, which
 * reads the whole date from the `<time>` in the details instead of piecing
 * one together from two fragments.
 */
function DateBlock({ event }: { event: EventItem }): ReactNode {
  return (
    <div className="block-event__date" aria-hidden="true">
      <span className="block-event__day text-strong-heading-small">{event.day}</span>
      <span className="block-event__month text-emphasis-body-small">{event.month}</span>
    </div>
  );
}

/** The title (the link, when there is one), tags, the date and place, and the description. */
function Details({
  event,
  level,
  linked,
  renderLink,
}: {
  event: EventItem;
  level: Level;
  linked: boolean;
  renderLink: EventsProps["renderLink"];
}): ReactNode {
  return (
    <div className="block-event__body">
      {createElement(
        `h${level}`,
        { className: "block-event__title text-strong-body-large" },
        linked
          ? blockLink(
              {
                id: event.id,
                label: event.title,
                href: event.href,
                render: event.render,
                onClick: event.onClick,
              },
              renderLink,
              { className: "block-event__link" },
            )
          : event.title,
      )}
      {event.tags != null && event.tags.length > 0 && (
        <div className="block-event__tags">
          {event.tags.map((tag, index) => (
            <Tag key={index} variant="neutral" appearance="subtle" shape="pill" size="sm">
              {tag}
            </Tag>
          ))}
        </div>
      )}
      <ul className="block-event__facts text-default-body-medium">
        <li className="block-event__fact block-event__fact--date">
          <time dateTime={event.dateTime}>{event.date}</time>
        </li>
        {event.location != null && (
          <li className="block-event__fact block-event__fact--location">{event.location}</li>
        )}
      </ul>
      {event.description != null && (
        <p className="block-event__description text-default-body-medium">{event.description}</p>
      )}
    </div>
  );
}

/**
 * What is coming up: a row each beside a date block, or a card each.
 *
 * The events are a list of articles. Each title is a heading one level below
 * the section's; with a link, the title is the link, stretched over the whole
 * event, and the action stays a button of its own above it. The date block is
 * decoration: the whole date is read from a `<time>`.
 */
export const Events = forwardRef<HTMLElement, EventsProps>(function Events(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    events,
    variant = "list",
    columns,
    align = "start",
    noEvents,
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
  const cards = variant === "cards";

  const item = (event: EventItem) => {
    const linked = event.href != null || event.render != null;
    const details = (
      <Details event={event} level={itemLevel} linked={linked} renderLink={renderLink} />
    );
    const action = event.action != null && (
      <div className="block-event__action">
        {blockLink(event.action, renderLink, { intent: "secondary", size: "sm" })}
      </div>
    );
    return (
      <article className={cx("block-event", linked && "block-event--linked")}>
        {cards ? (
          <Card padding="none" className="block-event__card">
            <div
              className={cx(
                "block-event__media",
                event.image != null && "block-event__media--image",
              )}
            >
              {event.image != null && (
                <img
                  className="block-event__image"
                  src={event.image.src}
                  alt={event.image.alt}
                  width={event.image.width}
                  height={event.image.height}
                  loading="lazy"
                  decoding="async"
                />
              )}
              <DateBlock event={event} />
            </div>
            {details}
            {action}
          </Card>
        ) : (
          <>
            <DateBlock event={event} />
            {details}
            {action}
          </>
        )}
      </article>
    );
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockEventsStyles({ variant, align }), className)}
    >
      <div className="block-events__layout">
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
        {events.length > 0 ? (
          <ul
            className={cx(
              cards && blockGridStyles({ columns: eventsColumns(columns), gap: "md" }),
              "block-events__list",
            )}
          >
            {events.map((event, index) => (
              <li key={eventKey(event) || index} className="block-events__item">
                {item(event)}
              </li>
            ))}
          </ul>
        ) : (
          noEvents != null && <div className="block-events__empty">{noEvents}</div>
        )}
        {footer != null && <div className="block-events__footer">{footer}</div>}
      </div>
    </Section>
  );
});
