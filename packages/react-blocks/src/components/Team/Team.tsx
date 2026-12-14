import { forwardRef, useId, type ReactNode } from "react";
import { Avatar, AvatarLabel, Card, SectionHeader, Tooltip } from "@ui-organized/react";
import {
  blockGridStyles,
  blockTeamStyles,
  cx,
  teamColumns,
  teamMemberKey,
  teamWallLink,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import { blockLink, blockLinkKey } from "../../internal/link.js";
import type { RenderLink } from "../../types.js";
import type { TeamMember, TeamMemberLink, TeamProps } from "./Team.types.js";

/** A member's avatar. Hidden from a screen reader: their name is beside it, or names it. */
function MemberAvatar({ member }: { member: TeamMember }) {
  return (
    <Avatar
      className="block-team__avatar"
      aria-hidden="true"
      size="xl"
      name={member.name}
      src={member.avatar}
      alt=""
    />
  );
}

/** The name and the role, stacked. */
function MemberText({ member }: { member: TeamMember }) {
  return (
    <div className="block-team__text">
      <p className="block-team__name text-strong-body-large">{member.name}</p>
      {member.role != null && (
        <p className="block-team__role text-default-body-medium">{member.role}</p>
      )}
    </div>
  );
}

/** One link: the icon alone, named by its label, or the label as a text link. */
function memberLink(link: TeamMemberLink, renderLink: RenderLink | undefined) {
  if (link.icon != null) {
    return blockLink({ ...link, label: null }, renderLink, {
      intent: "ghost",
      size: "sm",
      icon: link.icon,
      "aria-label": link.label,
    });
  }
  return blockLink(link, renderLink);
}

function MemberLinks({
  links,
  renderLink,
}: {
  links: TeamMemberLink[] | undefined;
  renderLink: RenderLink | undefined;
}): ReactNode {
  if (!links?.length) return null;
  return (
    <ul className="block-team__links">
      {links.map((link, index) => (
        <li key={blockLinkKey(link, index)}>{memberLink(link, renderLink)}</li>
      ))}
    </ul>
  );
}

/**
 * A wall's avatar, named in a Tooltip and by its accessible name: a link to
 * the member's first link when that goes somewhere, a picture otherwise.
 */
function WallAvatar({
  member,
  renderLink,
}: {
  member: TeamMember;
  renderLink: RenderLink | undefined;
}) {
  const avatar = <MemberAvatar member={member} />;
  const link = teamWallLink(member.links, (l) => l.href != null || l.render != null);
  return (
    <Tooltip content={member.name}>
      {link ? (
        blockLink({ ...link, label: avatar }, renderLink, {
          className: "block-team__wall-link",
          "aria-label": member.name,
        })
      ) : (
        <div className="block-team__wall-avatar" role="img" aria-label={member.name}>
          {avatar}
        </div>
      )}
    </Tooltip>
  );
}

/**
 * A heading over the people behind a product: a grid of faces, cards with a
 * bio and links, a row each, or a wall of avatars.
 *
 * The people are a list, so a screen reader hears how many there are. An
 * avatar is hidden beside the name it repeats; in a wall, where there is no
 * name to read, each avatar is named for its person, and a link when their
 * first link goes somewhere. An icon link is named by its label.
 */
export const Team = forwardRef<HTMLElement, TeamProps>(function Team(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    members,
    variant = "grid",
    align = "center",
    columns,
    invite,
    renderLink,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const gridded = variant === "grid" || variant === "cards";

  const member = (person: TeamMember) => {
    switch (variant) {
      case "cards":
        return (
          <Card padding="none" className="block-team__card">
            <div className="block-team__body">
              <MemberAvatar member={person} />
              <MemberText member={person} />
              {person.bio != null && (
                <p className="block-team__bio text-default-body-medium">{person.bio}</p>
              )}
              <MemberLinks links={person.links} renderLink={renderLink} />
            </div>
          </Card>
        );
      case "list":
        return (
          <>
            <AvatarLabel
              className="block-team__person"
              size="lg"
              name={person.name}
              description={person.role}
              src={person.avatar}
            />
            {person.bio != null && (
              <p className="block-team__bio text-default-body-medium">{person.bio}</p>
            )}
            <MemberLinks links={person.links} renderLink={renderLink} />
          </>
        );
      case "wall":
        return <WallAvatar member={person} renderLink={renderLink} />;
      default:
        return (
          <>
            <MemberAvatar member={person} />
            <MemberText member={person} />
          </>
        );
    }
  };

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockTeamStyles({ variant, align }), className)}
    >
      <div className="block-team__layout">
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
            gridded &&
              blockGridStyles({
                columns: teamColumns(variant, columns),
                gap: variant === "grid" ? "lg" : "md",
              }),
            "block-team__list",
          )}
        >
          {members.map((person) => (
            <li key={teamMemberKey(person)} className="block-team__item">
              {member(person)}
            </li>
          ))}
          {invite != null && (
            <li className="block-team__item block-team__item--invite">
              {variant === "cards" ? (
                <Card padding="none" className="block-team__card">
                  <div className="block-team__invite">{invite}</div>
                </Card>
              ) : (
                <div className="block-team__invite">{invite}</div>
              )}
            </li>
          )}
        </ul>
      </div>
    </Section>
  );
});
