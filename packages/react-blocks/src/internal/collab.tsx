import { Avatar, Tag } from "@ui-organized/react";
import type { BlockPersonData } from "@ui-organized/blocks-core";

/**
 * A person's avatar beside words that already name them (an actor's sentence,
 * a comment's author line, a conversation's title), so it is decorative: no
 * alt text, and hidden from assistive technology. Its initials come from the
 * name when there is no photo.
 */
export function PersonAvatar({ person }: { person: Pick<BlockPersonData, "name" | "avatar"> }) {
  return <Avatar size="sm" name={person.name} src={person.avatar} alt="" aria-hidden="true" />;
}

/**
 * An unread count: a solid brand Tag whose number is drawn and hidden, and
 * whose words (`label`, such as "Unread: 3") are said in a visually hidden
 * span with the block's own class for it. Draw it only when `label` is not
 * empty: `blockUnreadLabel` is empty for nothing unread.
 */
export function UnreadCount({
  count,
  label,
  className,
  srClassName,
}: {
  count: number;
  label: string;
  className: string;
  srClassName: string;
}) {
  return (
    <Tag variant="brand" appearance="solid" size="sm" className={className}>
      <span aria-hidden="true">{count}</span>
      <span className={srClassName}>{label}</span>
    </Tag>
  );
}
