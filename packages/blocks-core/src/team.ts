/**
 * Team: the people behind a product, as a grid of faces, cards with a bio, a
 * list of rows, or a wall of avatars.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/team.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockAlign } from "./layout.js";
import type {
  BlockIconLinkData,
  BlockTeamColumns,
  BlockTeamMemberData,
  BlockTeamVariant,
} from "./showcase.js";

/**
 * A Team block's root, on top of the section classes: how its people are
 * shown, and whether the heading (and a wall's avatars) centre or start at the
 * edge.
 */
export const blockTeamStyles = cva("block-team", {
  variants: {
    variant: {
      grid: "block-team--grid",
      cards: "block-team--cards",
      list: "block-team--list",
      wall: "block-team--wall",
    } satisfies Record<BlockTeamVariant, string>,
    align: {
      center: "block-team--align-center",
      start: "block-team--align-start",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { variant: "grid", align: "center" },
});

export type BlockTeamVariants = VariantProps<typeof blockTeamStyles>;

/**
 * The Grid columns a Team block's `grid` or `cards` lays out at its widest:
 * the block's own `columns` when it has them, or four, three for `cards`,
 * whose bios need the room. A `list` and a `wall` have no columns: the first is
 * a row a person, the second packs as many avatars as fit.
 */
export function teamColumns(
  variant: BlockTeamVariant | undefined,
  columns?: BlockTeamColumns,
): BlockTeamColumns {
  return columns ?? (variant === "cards" ? 3 : 4);
}

/** A member's key in a list: its `id`, or its name. */
export function teamMemberKey(member: Pick<BlockTeamMemberData, "id" | "name">): string {
  return member.id ?? member.name;
}

/**
 * The link a `wall` avatar follows: the member's first link, when it goes
 * somewhere. Without one, the avatar is a picture named for the person, not a
 * link; a later link never stands in for the first.
 *
 * "Goes somewhere" is an `href` unless the adapter says otherwise: React's
 * router link is a `render` element, Vue's a `to`.
 */
export function teamWallLink<L extends object>(
  links: readonly L[] | undefined,
  goes: (link: L) => boolean = (link) => (link as Pick<BlockIconLinkData, "href">).href != null,
): L | undefined {
  const first = links?.[0];
  return first !== undefined && goes(first) ? first : undefined;
}
