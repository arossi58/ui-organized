import { createElement, forwardRef } from "react";
import { Avatar, Icon, Tag } from "@ui-organized/react";
import {
  blockProfileHeaderStyles,
  blockToneAttributes,
  cx,
  profileDetailKey,
  profileStatKey,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import { textOf } from "../Integrations/text.js";
import type { ProfileHeaderProps } from "./ProfileHeader.types.js";

/**
 * The top of a person's or a team's page: an avatar, their name as the page's
 * heading, a handle, a role, a bio, a row of short facts, a few figures, the
 * page's actions and its tabs. With `layout="cover"`, a picture across the
 * top that the avatar rides up over.
 *
 * Not a section band: a `<header>` that takes a Section's `tone` and nothing
 * else of its layout, so it sits at the top of whatever page holds it. The
 * avatar is decoration, since the name is the heading right beside it. The
 * figures are a description list, each a label and its value, and a figure
 * that links is named for both.
 */
export const ProfileHeader = forwardRef<HTMLElement, ProfileHeaderProps>(function ProfileHeader(
  {
    profile,
    layout = "plain",
    cover,
    headingLevel = 1,
    avatarSize = "xl",
    stats,
    statsLabel = "Stats",
    actions,
    tabs,
    align = "start",
    tone = "default",
    renderLink,
    render,
    className,
    ...props
  },
  ref,
) {
  const { details } = profile;

  return renderHost(
    "header",
    render,
    {
      ...props,
      ...blockToneAttributes(tone),
      className: cx(blockProfileHeaderStyles({ layout, align, tone, avatarSize }), className),
      ref: ref as never,
    },
    <>
      {layout === "cover" && cover != null && (
        <div className="block-profile-header__cover">{cover}</div>
      )}
      <div className="block-profile-header__inner">
        <div className="block-profile-header__main">
          <Avatar
            className="block-profile-header__avatar"
            aria-hidden="true"
            size={avatarSize}
            name={profile.nameText ?? textOf(profile.name)}
            src={profile.avatar}
            alt=""
          />
          <div className="block-profile-header__identity">
            <div className="block-profile-header__title">
              {createElement(
                `h${headingLevel}`,
                { className: "block-profile-header__name text-strong-heading-large" },
                profile.name,
              )}
              {profile.badge != null && (
                <Tag variant={profile.badgeTone ?? "neutral"} appearance="subtle" size="sm">
                  {profile.badge}
                </Tag>
              )}
            </div>
            {profile.handle != null && (
              <p className="block-profile-header__handle text-default-body-medium">
                {profile.handle}
              </p>
            )}
            {profile.description != null && (
              <p className="block-profile-header__description text-default-body-medium">
                {profile.description}
              </p>
            )}
          </div>
          {actions != null && <div className="block-profile-header__actions">{actions}</div>}
        </div>
        {profile.bio != null && (
          <p className="block-profile-header__bio text-default-body-large">{profile.bio}</p>
        )}
        {details != null && details.length > 0 && (
          <ul className="block-profile-header__details text-default-body-medium">
            {details.map(({ icon, ...detail }, index) => (
              <li key={profileDetailKey(detail, index)} className="block-profile-header__detail">
                {icon != null && (
                  <span className="block-profile-header__detail-icon">
                    <Icon name={icon} size={16} />
                  </span>
                )}
                {detail.href != null || detail.render != null ? (
                  blockLink(detail, renderLink, { className: "block-profile-header__link" })
                ) : (
                  <span className="block-profile-header__detail-label">{detail.label}</span>
                )}
              </li>
            ))}
          </ul>
        )}
        {stats != null && stats.length > 0 && (
          <div className="block-profile-header__stats" role="group" aria-label={statsLabel}>
            <dl className="block-profile-header__stat-list">
              {stats.map((stat) => (
                <div key={profileStatKey(stat)} className="block-profile-header__stat">
                  <dt className="block-profile-header__stat-label text-default-body-small">
                    {stat.label}
                  </dt>
                  <dd className="block-profile-header__stat-value text-strong-body-large">
                    {stat.href != null || stat.render != null
                      ? blockLink(
                          {
                            label: stat.value,
                            href: stat.href,
                            render: stat.render,
                            onClick: stat.onClick,
                          },
                          renderLink,
                          {
                            className: "block-profile-header__link",
                            "aria-label": `${stat.value} ${stat.label}`,
                          },
                        )
                      : stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
      {tabs != null && <div className="block-profile-header__tabs">{tabs}</div>}
    </>,
  );
});
