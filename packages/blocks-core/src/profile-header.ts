/**
 * ProfileHeader: the top of a person's or a team's page.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/profile-header.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockProfileData, BlockProfileHeaderLayout, BlockStatItemData } from "./app.js";
import type { BlockAlign, BlockTone } from "./layout.js";

/** The sizes a ProfileHeader's avatar comes in: the library Avatar's two largest. */
export type BlockProfileAvatarSize = "lg" | "xl";

/**
 * A ProfileHeader's root: whether it has a cover, where its text sits, its
 * surface, and its avatar's size (which sets how far the avatar rides up over
 * a cover).
 *
 * Not a section, so it carries no section classes. `inverse` also needs
 * `blockToneAttributes`, as a section's does.
 */
export const blockProfileHeaderStyles = cva("block-profile-header", {
  variants: {
    layout: {
      plain: "block-profile-header--plain",
      cover: "block-profile-header--cover",
    } satisfies Record<BlockProfileHeaderLayout, string>,
    align: {
      start: "block-profile-header--align-start",
      center: "block-profile-header--align-center",
    } satisfies Record<BlockAlign, string>,
    tone: {
      default: "block-profile-header--tone-default",
      subtle: "block-profile-header--tone-subtle",
      inverse: "block-profile-header--tone-inverse",
      none: "block-profile-header--tone-none",
    } satisfies Record<BlockTone, string>,
    avatarSize: {
      lg: "block-profile-header--avatar-lg",
      xl: "block-profile-header--avatar-xl",
    } satisfies Record<BlockProfileAvatarSize, string>,
  },
  defaultVariants: { layout: "plain", align: "start", tone: "default", avatarSize: "xl" },
});

export type BlockProfileHeaderVariants = VariantProps<typeof blockProfileHeaderStyles>;

/** A stat's key in a list: its label, which a profile never repeats. */
export function profileStatKey(stat: Pick<BlockStatItemData, "label">): string {
  return stat.label;
}

/** A detail's key in a list: its place and its label, since two details may read the same. */
export function profileDetailKey(
  detail: NonNullable<BlockProfileData["details"]>[number],
  index: number,
): string {
  return `${index}-${detail.label}`;
}
