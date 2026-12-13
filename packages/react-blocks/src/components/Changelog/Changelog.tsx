import { createElement, forwardRef, useId } from "react";
import { internalGlyph as glyph, SectionHeader, Tag } from "@ui-organized/react";
import {
  CHANGELOG_CHANGE_LABELS,
  CHANGELOG_CHANGE_VARIANTS,
  blockChangelogStyles,
  changelogReleaseId,
  cx,
  groupChangelogChanges,
  type BlockChangelogChangeType,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import { blockLink } from "../../internal/link.js";
import type { ChangelogChange, ChangelogProps } from "./Changelog.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A heading over a product's releases, newest first: each an article with its
 * version, date, a headline and what changed.
 *
 * Each release takes its `id` (or its version) as its element's id, and its
 * version is a heading holding a link to that anchor, so `/changelog#6.4.0`
 * lands on it and a reader can copy the link. The date is a `<time>`. A
 * release's changes are gathered by kind under a Tag each, or kept in the
 * order given with a Tag a line. The block sorts, dates and fetches nothing.
 */
export const Changelog = forwardRef<HTMLElement, ChangelogProps>(function Changelog(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    releases,
    variant = "rail",
    changeLabels,
    groupChanges = true,
    changeLinkLabel = "View change",
    footer,
    align = "start",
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
  const versionLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;

  const kind = (type: BlockChangelogChangeType | undefined) =>
    type != null && type in CHANGELOG_CHANGE_LABELS ? (
      <Tag
        className="block-changelog__kind"
        variant={CHANGELOG_CHANGE_VARIANTS[type]}
        appearance="subtle"
        size="sm"
      >
        {changeLabels?.[type] ?? CHANGELOG_CHANGE_LABELS[type]}
      </Tag>
    ) : null;

  const line = (change: ChangelogChange) => (
    <>
      <span className="block-changelog__change-text">{change.text}</span>
      {change.href != null &&
        blockLink({ label: null, href: change.href }, renderLink, {
          intent: "ghost",
          size: "sm",
          icon: glyph("arrow-up"),
          className: "block-changelog__change-link",
          "aria-label": `${changeLinkLabel}: ${change.text}`,
        })}
    </>
  );

  const changesOf = (changes: ChangelogChange[] | undefined) => {
    if (!changes?.length) return null;
    if (!groupChanges) {
      return (
        <ul className="block-changelog__changes block-changelog__changes--flat text-default-body-medium">
          {changes.map((change, index) => (
            <li key={index} className="block-changelog__change">
              {kind(change.type)}
              <span className="block-changelog__change-main">{line(change)}</span>
            </li>
          ))}
        </ul>
      );
    }
    return (
      <ul className="block-changelog__groups">
        {groupChangelogChanges(changes).map((group) => (
          <li key={group.type ?? ""} className="block-changelog__group">
            {kind(group.type)}
            <ul className="block-changelog__changes text-default-body-medium">
              {group.changes.map((change, index) => (
                <li key={index} className="block-changelog__change">
                  {line(change)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockChangelogStyles({ variant, align }), className)}
    >
      <div className="block-changelog__layout">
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
        <ol className="block-changelog__list">
          {releases.map((release) => {
            const id = changelogReleaseId(release);
            return (
              <li key={id} className="block-changelog__item">
                <article id={id} className="block-changelog__release">
                  <div className="block-changelog__meta">
                    {createElement(
                      `h${versionLevel}`,
                      { className: "block-changelog__version text-strong-heading-small" },
                      <a className="block-changelog__anchor" href={`#${id}`}>
                        {release.version}
                      </a>,
                    )}
                    {release.badge != null && (
                      <Tag
                        className="block-changelog__badge"
                        variant="brand"
                        appearance="subtle"
                        size="sm"
                      >
                        {release.badge}
                      </Tag>
                    )}
                    {release.date != null && (
                      <time
                        className="block-changelog__date text-default-body-small"
                        dateTime={release.dateTime}
                      >
                        {release.date}
                      </time>
                    )}
                  </div>
                  <div className="block-changelog__body">
                    {release.title != null && (
                      <p className="block-changelog__title text-strong-body-large">
                        {release.title}
                      </p>
                    )}
                    {release.summary != null && (
                      <p className="block-changelog__summary text-default-body-medium">
                        {release.summary}
                      </p>
                    )}
                    {release.content != null && (
                      <div className="block-changelog__content">{release.content}</div>
                    )}
                    {changesOf(release.changes)}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
        {footer != null && <div className="block-changelog__footer">{footer}</div>}
      </div>
    </Section>
  );
});
