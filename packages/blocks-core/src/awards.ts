/**
 * Awards: the prizes and recognition a product has won, as badges in a grid
 * or one row each.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/awards.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockAlign } from "./layout.js";
import type { BlockAwardItemData, BlockAwardsColumns, BlockAwardsVariant } from "./showcase.js";
import { logoCloudColumns } from "./styles.js";

/**
 * An Awards block's root, on top of the section classes: badges in a grid or
 * a row each, and whether the heading and the grid's rows centre or start at
 * the edge.
 */
export const blockAwardsStyles = cva("block-awards", {
  variants: {
    variant: {
      grid: "block-awards--grid",
      list: "block-awards--list",
    } satisfies Record<BlockAwardsVariant, string>,
    align: {
      center: "block-awards--align-center",
      start: "block-awards--align-start",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { variant: "grid", align: "center" },
});

export type BlockAwardsVariants = VariantProps<typeof blockAwardsStyles>;

/**
 * The grid columns for `count` awards at the widest: a LogoCloud's, since an
 * award is a logo with a line or two under it. One each up to six, so they
 * fit in a row; past that, four, five or six, whichever leaves the fewest gaps
 * in the last row.
 */
export function awardsColumns(count: number): BlockAwardsColumns {
  return logoCloudColumns(count);
}

/** An award's key in a list: its `id`, or its title. */
export function awardKey(item: Pick<BlockAwardItemData, "id" | "title">): string {
  return item.id ?? item.title;
}
