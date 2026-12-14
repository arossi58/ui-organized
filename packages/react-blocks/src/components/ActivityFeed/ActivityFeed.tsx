import { createElement, forwardRef, useEffect, useId, useRef, type Ref } from "react";
import { Avatar, Button, FeaturedIcon, Skeleton, Tag } from "@ui-organized/react";
import {
  ACTIVITY_FEED_LABELS,
  ACTIVITY_FEED_SKELETON_ROWS,
  activityFeedGroups,
  activityHasUnread,
  activityItemCount,
  activityItemMarker,
  activityItemTarget,
  activityItemTone,
  activityUnreadCountLabel,
  blockActivityFeedStyles,
  blockHeadingLevelBelow,
  cx,
  type BlockActivityFeedVariant,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import type { RenderLink } from "../../types.js";
import type { ActivityFeedItem, ActivityFeedProps } from "./ActivityFeed.types.js";

/**
 * A list of things that happened, newest first, grouped by day: the body of an
 * activity card or a notifications panel.
 *
 * The block holds no items. Each group is a section named by its heading, over
 * a list; flat `items` are one list. An item's sentence names who did it, so
 * the actor's avatar beside it is decorative. Unread is a dot and a hidden
 * word, never colour alone. An item with a target is one link or button, its
 * sentence, stretched over the whole row.
 */
export const ActivityFeed = forwardRef<HTMLElement, ActivityFeedProps>(function ActivityFeed(
  {
    title,
    headingLevel = 2,
    description,
    actions,
    variant = "feed",
    groups,
    items,
    unreadLabel = ACTIVITY_FEED_LABELS.unread,
    unreadCount,
    unreadCountLabel = ACTIVITY_FEED_LABELS.unreadCount,
    markAllReadLabel,
    onMarkAllRead,
    onItemActivate,
    empty,
    footer,
    loading = false,
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const lists = activityFeedGroups(groups, items);
  const count = activityItemCount(lists);
  const markAll = markAllReadLabel != null && activityHasUnread(lists, unreadCount);
  const level = blockHeadingLevelBelow(headingLevel);

  // "Mark all as read" leaves once nothing is unread. If focus left with it,
  // it moves to the first item's link or button, else stays with the page.
  const root = useRef<HTMLElement | null>(null);
  const setRoot = (el: HTMLElement | null) => {
    root.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref != null) ref.current = el;
  };
  const markedAll = useRef(false);
  useEffect(() => {
    if (markAll || !markedAll.current) return;
    markedAll.current = false;
    root.current?.querySelector<HTMLElement>(".block-activity-feed__link")?.focus();
  }, [markAll]);

  const list = (entries: readonly ActivityFeedItem[]) => (
    <ul className="block-activity-feed__list">
      {entries.map((item) => (
        <Item
          key={item.id}
          item={item}
          variant={variant}
          unreadLabel={unreadLabel}
          onItemActivate={onItemActivate}
          renderLink={renderLink}
        />
      ))}
    </ul>
  );

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockActivityFeedStyles({ variant }), className),
      ref: setRoot as Ref<never>,
    },
    <>
      <div className="block-activity-feed__header">
        <div className="block-activity-feed__heading">
          <div className="block-activity-feed__title-row">
            {createElement(
              `h${headingLevel}`,
              { className: "block-activity-feed__title text-strong-heading-small" },
              <span id={titleId}>{title}</span>,
            )}
            {unreadCount != null && unreadCount > 0 && (
              <Tag
                variant="brand"
                appearance="solid"
                size="sm"
                className="block-activity-feed__count"
              >
                <span aria-hidden="true">{unreadCount}</span>
                <span className="block-activity-feed__sr">
                  {activityUnreadCountLabel(unreadCountLabel, unreadCount)}
                </span>
              </Tag>
            )}
          </div>
          {description != null && (
            <p className="block-activity-feed__description text-default-body-medium">
              {description}
            </p>
          )}
        </div>
        {(markAll || actions != null) && (
          <div className="block-activity-feed__actions">
            {markAll && (
              <Button
                intent="ghost"
                size="sm"
                className="block-activity-feed__mark-read"
                onClick={(event) => {
                  markedAll.current =
                    event.currentTarget === event.currentTarget.ownerDocument.activeElement;
                  onMarkAllRead?.();
                }}
              >
                {markAllReadLabel}
              </Button>
            )}
            {actions}
          </div>
        )}
      </div>
      <div className="block-activity-feed__body" aria-busy={loading || undefined}>
        {lists.map((group, index) =>
          group.title == null ? (
            <div key={group.id} className="block-activity-feed__ungrouped">
              {list(group.items)}
            </div>
          ) : (
            <section
              key={group.id}
              className="block-activity-feed__group"
              aria-labelledby={`${titleId}-group-${index}`}
            >
              {createElement(
                `h${level}`,
                {
                  id: `${titleId}-group-${index}`,
                  className: "block-activity-feed__group-title text-emphasis-body-small",
                },
                group.title,
              )}
              {list(group.items)}
            </section>
          ),
        )}
        {loading && (
          <div className="block-activity-feed__loading">
            {Array.from({ length: ACTIVITY_FEED_SKELETON_ROWS }, (_, index) => (
              <div key={index} className="block-activity-feed__skeleton">
                <Skeleton variant="circle" width={32} height={32} />
                <Skeleton variant="text" lines={2} />
              </div>
            ))}
          </div>
        )}
        {count === 0 && !loading && empty != null && (
          <div className="block-activity-feed__empty">{empty}</div>
        )}
      </div>
      {footer != null && <div className="block-activity-feed__footer">{footer}</div>}
    </>,
  );
});

/** One row: its marker, its sentence (the link or button when it has a target), its detail and time. */
function Item({
  item,
  variant,
  unreadLabel,
  onItemActivate,
  renderLink,
}: {
  item: ActivityFeedItem;
  variant: BlockActivityFeedVariant;
  unreadLabel: string;
  onItemActivate: ((id: string) => void) | undefined;
  renderLink: RenderLink | undefined;
}) {
  const marker = activityItemMarker(variant, item);
  const target = activityItemTarget(item, onItemActivate != null);
  const tone = activityItemTone(item);
  const activate = onItemActivate ? () => onItemActivate(item.id) : undefined;

  return (
    <li
      className={cx(
        "block-activity-feed__item",
        item.unread && "block-activity-feed__item--unread",
        target !== "none" && "block-activity-feed__item--linked",
      )}
    >
      {marker === "avatar" && item.actor != null && (
        <div className="block-activity-feed__media">
          <Avatar
            size="sm"
            name={item.actor.name}
            src={item.actor.avatar}
            alt=""
            aria-hidden="true"
          />
        </div>
      )}
      {marker === "icon" && item.icon != null && (
        <div
          className={
            variant === "timeline" ? "block-timeline__marker" : "block-activity-feed__media"
          }
        >
          <FeaturedIcon icon={item.icon} size="sm" variant={tone} />
        </div>
      )}
      {marker === "dot" && (
        <div className="block-timeline__marker">
          <span className={`block-timeline__dot block-activity-feed__dot--${tone}`} />
        </div>
      )}
      <div className="block-activity-feed__content">
        <p className="block-activity-feed__text text-default-body-medium">
          {target === "none"
            ? item.text
            : blockLink({ label: item.text, href: item.href, onClick: activate }, renderLink, {
                className: "block-activity-feed__link",
              })}
        </p>
        {item.detail != null && (
          <p className="block-activity-feed__detail text-default-body-small">{item.detail}</p>
        )}
        <time
          className="block-activity-feed__date text-default-body-small"
          dateTime={item.dateTime}
        >
          {item.date}
        </time>
      </div>
      {item.unread && (
        <span className="block-activity-feed__unread">
          <span className="block-activity-feed__sr">{unreadLabel}</span>
        </span>
      )}
    </li>
  );
}
