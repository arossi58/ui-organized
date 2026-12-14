/**
 * Locations: the places a business can be found, as a list beside or under a
 * map the caller supplies.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/locations.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockLocationData, BlockLocationsLayout } from "./forms.js";
import type { BlockAlign, BlockGridColumns } from "./layout.js";

/** Which side of a `split` Locations block the map sits on. */
export type BlockLocationsMapPosition = "start" | "end";

/**
 * A Locations block's root, on top of the section classes: the list beside the
 * map or under it, the side the map is on, whether there is a map at all, and
 * whether the heading centres or starts at the edge.
 */
export const blockLocationsStyles = cva("block-locations", {
  variants: {
    layout: {
      split: "block-locations--split",
      stacked: "block-locations--stacked",
    } satisfies Record<BlockLocationsLayout, string>,
    mapPosition: {
      start: "block-locations--map-start",
      end: "block-locations--map-end",
    } satisfies Record<BlockLocationsMapPosition, string>,
    align: {
      start: "block-locations--align-start",
      center: "block-locations--align-center",
    } satisfies Record<BlockAlign, string>,
    map: {
      true: "block-locations--with-map",
      false: "block-locations--no-map",
    },
  },
  defaultVariants: { layout: "split", mapPosition: "end", align: "start", map: false },
});

export type BlockLocationsVariants = VariantProps<typeof blockLocationsStyles>;

/** A place's key in the list, and the id `selected` names: its `id`, or its name. */
export function locationKey(location: Pick<BlockLocationData, "id" | "name">): string {
  return location.id ?? location.name;
}

/**
 * Whether the places are laid out as a grid: always, except beside a map,
 * where they are one column.
 */
export function locationsGridded(layout: BlockLocationsLayout | undefined, map: boolean): boolean {
  return !map || layout === "stacked";
}

/**
 * The Grid columns a grid of places lays out at its widest: three, or two when
 * there are one, two or four places, so no row is left with a lone card.
 */
export function locationsColumns(count: number): BlockGridColumns {
  return count <= 2 || count === 4 ? 2 : 3;
}

/**
 * The place shown as selected: `selected` when the list has a place by that
 * key, or `null` when it doesn't, so an unknown id selects nothing.
 */
export function resolveLocation(
  locations: readonly Pick<BlockLocationData, "id" | "name">[],
  selected: string | null | undefined,
): string | null {
  if (selected == null) return null;
  return locations.some((location) => locationKey(location) === selected) ? selected : null;
}
