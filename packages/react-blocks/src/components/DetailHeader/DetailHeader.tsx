import {
  cloneElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  AvatarLabel,
  DescriptionList,
  DescriptionListItem,
  Icon,
  internalGlyph as glyph,
  SectionHeader,
  Tag,
  Timer,
} from "@ui-organized/react";
import {
  BANNER_COUNTDOWN_PARTS,
  DETAIL_HEADER_COVER_THEME,
  bannerRemaining,
  blockDetailHeaderStyles,
  cx,
  detailHeaderCrumbKey,
  detailHeaderCrumbKind,
  detailHeaderIsCover,
} from "@ui-organized/blocks-core";
import { blockLink } from "../../internal/link.js";
import { Section } from "../Section/Section.js";
import type {
  DetailHeaderBreadcrumb,
  DetailHeaderCountdown,
  DetailHeaderProps,
} from "./DetailHeader.types.js";

/**
 * The trail, in the library Breadcrumb's own markup and classes, written out
 * because Breadcrumb draws a crumb as a plain `<a href>` and nothing else: a
 * crumb here goes through its own `render`, then the block's `renderLink`. A
 * test renders Breadcrumb beside this and fails on any difference.
 */
function Trail({
  crumbs,
  label,
  renderLink,
}: {
  crumbs: DetailHeaderBreadcrumb[];
  label: string;
  renderLink: DetailHeaderProps["renderLink"];
}): ReactNode {
  return (
    <nav
      aria-label={label}
      className="breadcrumb text-default-body-medium block-detail-header__breadcrumbs"
    >
      <ol className="breadcrumb__list">
        {crumbs.map((crumb, index) => {
          const element = crumb.render ?? renderLink?.(crumb);
          const kind = detailHeaderCrumbKind(
            index,
            crumbs.length,
            element != null || Boolean(crumb.href),
          );
          return (
            <li key={detailHeaderCrumbKey(crumb, index)} className="breadcrumb__item">
              {kind === "link" ? (
                <CrumbLink crumb={crumb} element={element} />
              ) : (
                <span
                  className="breadcrumb__current"
                  aria-current={kind === "current" ? "page" : undefined}
                >
                  {crumb.label}
                </span>
              )}
              {kind !== "current" && (
                <span className="breadcrumb__separator" aria-hidden="true">
                  <Icon name={glyph("chevron-right")} size={16} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** A crumb's link: the caller's element with the crumb's class and label, or an `<a href>`. */
function CrumbLink({
  crumb,
  element,
}: {
  crumb: DetailHeaderBreadcrumb;
  element: ReactElement | undefined;
}): ReactNode {
  if (element == null) {
    return (
      <a href={crumb.href} className="breadcrumb__link" onClick={crumb.onClick}>
        {crumb.label}
      </a>
    );
  }
  const own = element.props as {
    className?: string;
    onClick?: MouseEventHandler<HTMLElement>;
  };
  // The crumb's handler first, then the element's own, as `blockLink` chains them.
  const onClick =
    crumb.onClick || own.onClick
      ? (event: MouseEvent<HTMLElement>) => {
          crumb.onClick?.(event);
          own.onClick?.(event);
        }
      : undefined;
  return cloneElement(
    element as ReactElement<Record<string, unknown>>,
    { className: cx("breadcrumb__link", own.className), onClick },
    crumb.label,
  );
}

/**
 * The countdown, which reads the clock only once mounted, as Banner's does:
 * the server's markup and the first render hold its place with an invisible
 * Timer at zero, never started, so no time is printed that the reader's clock
 * then changes. Ended on arrival, it calls `onComplete` once and renders
 * nothing.
 */
function Countdown({
  countdown,
  onComplete,
}: {
  countdown: DetailHeaderCountdown;
  onComplete?: () => void;
}) {
  const parts = [...(countdown.parts ?? BANNER_COUNTDOWN_PARTS)];
  const [startMs, setStartMs] = useState<number | null>(null);
  // The latest callback, so a new one each render doesn't restart the clock.
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    const remaining = bannerRemaining(countdown.to, Date.now());
    setStartMs(remaining);
    if (remaining === 0) complete.current?.();
  }, [countdown.to]);

  if (startMs === 0) return null;
  return (
    <div className="block-detail-header__countdown">
      {startMs === null ? (
        <span key="placeholder" className="block-detail-header__placeholder" aria-hidden="true">
          <Timer parts={parts} size="lg" variant="boxed" />
        </span>
      ) : (
        <Timer
          key="countdown"
          countdown
          startMs={startMs}
          targetMs={0}
          autoStart
          parts={parts}
          size="lg"
          variant="boxed"
          onComplete={() => complete.current?.()}
        />
      )}
    </div>
  );
}

/**
 * The top of one entry's page, such as a post, an event or a case study: a
 * trail back to its collection, its tags, its title, who wrote it and when, a
 * row of facts, a countdown, actions and a cover.
 *
 * The text comes first in the document in every layout, so the title is the
 * first thing a screen reader meets. In `cover` the text is laid over the
 * media on a scrim, in the dark mode's colours whatever the page's mode.
 */
export const DetailHeader = forwardRef<HTMLElement, DetailHeaderProps>(function DetailHeader(
  {
    layout = "stacked",
    align = "start",
    breadcrumbs,
    breadcrumbLabel = "Breadcrumb",
    tags,
    eyebrow,
    title,
    description,
    headingLevel = 1,
    byline,
    meta,
    countdown,
    onCountdownComplete,
    actions,
    media,
    mediaPosition = "end",
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const hasMedia = media != null;
  const cover = detailHeaderIsCover(layout, hasMedia);

  return (
    <Section
      ref={ref}
      aria-labelledby={named ? undefined : titleId}
      {...props}
      className={cx(
        blockDetailHeaderStyles({ layout, align, mediaPosition, media: hasMedia }),
        className,
      )}
    >
      <div className="block-detail-header__layout">
        <div
          className="block-detail-header__body"
          data-theme={cover ? DETAIL_HEADER_COVER_THEME : undefined}
        >
          {breadcrumbs != null && breadcrumbs.length > 0 && (
            <Trail crumbs={breadcrumbs} label={breadcrumbLabel} renderLink={renderLink} />
          )}
          <div className="block-detail-header__heading">
            {tags != null && tags.length > 0 && (
              <ul className="block-detail-header__tags">
                {tags.map((tag, index) => (
                  <li key={`${tag}-${index}`}>
                    <Tag variant="brand" appearance="subtle">
                      {tag}
                    </Tag>
                  </li>
                ))}
              </ul>
            )}
            <SectionHeader
              size="lg"
              align={align}
              eyebrow={eyebrow}
              title={<span id={titleId}>{title}</span>}
              description={description}
              headingLevel={headingLevel}
            />
          </div>
          {byline != null && (
            <div className="block-detail-header__byline">
              <AvatarLabel
                name={byline.author.name}
                description={byline.author.description}
                src={byline.author.avatar}
                size="md"
              />
              {(byline.date != null || byline.detail != null) && (
                <p className="block-detail-header__published text-default-body-medium">
                  {byline.date != null && (
                    <time className="block-detail-header__date" dateTime={byline.dateTime}>
                      {byline.date}
                    </time>
                  )}
                  {byline.detail != null && (
                    <span className="block-detail-header__detail">{byline.detail}</span>
                  )}
                </p>
              )}
            </div>
          )}
          {meta != null && meta.length > 0 && (
            <DescriptionList layout="stacked" className="block-detail-header__meta">
              {meta.map((item, index) => (
                <DescriptionListItem key={index} term={item.label}>
                  {item.href != null || item.render != null
                    ? blockLink(
                        {
                          label: item.value,
                          href: item.href,
                          render: item.render,
                          onClick: item.onClick,
                        },
                        renderLink,
                        { intent: "link" },
                      )
                    : item.value}
                </DescriptionListItem>
              ))}
            </DescriptionList>
          )}
          {countdown != null && (
            <Countdown countdown={countdown} onComplete={onCountdownComplete} />
          )}
          {actions != null && <div className="block-detail-header__actions">{actions}</div>}
        </div>
        {hasMedia && <div className="block-detail-header__media">{media}</div>}
      </div>
    </Section>
  );
});
