import type { ReactElement, ReactNode } from "react";
import type {
  BlockLocationData,
  BlockLocationDetailData,
  BlockLocationsLayout,
  BlockLocationsMapPosition,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One line of a place's details, such as its hours or its phone number. */
export type LocationDetail = BlockLocationDetailData;

/** One place in a Locations block. */
export interface Location extends Omit<BlockLocationData, "action"> {
  /** A link under the details, such as "Get directions". */
  action?: BlockLink;
}

export interface LocationsProps extends BlockSectionProps, BlockHeadingProps {
  /** The places, in reading order. */
  locations: Location[];
  /**
   * `split` sets the list beside the map from the md breakpoint, and stacks
   * them below it. `stacked` puts the map above the list, which is then a grid
   * of places. Defaults to `split`.
   */
  layout?: BlockLocationsLayout;
  /**
   * `split` only: the side the map is on. Below md the map comes first for
   * `start` and last for `end`. Defaults to `end`.
   */
  mapPosition?: BlockLocationsMapPosition;
  /**
   * The map: an image, an embed, or a map engine's own element. The block
   * ships no map; it gives this a sized, rounded frame, which whatever is
   * passed fills. Without one, the places are a grid across the full width.
   */
  map?: ReactNode;
  /**
   * Makes each place's name a button that says which place the map should
   * show. The block marks the selected place and does nothing else: moving the
   * map is the caller's, from `selected` or `onLocationActivate`. Defaults to
   * false.
   */
  selectable?: boolean;
  /** The selected place's id (or its name, when it has no id), or `null` for none. Controlled. */
  selected?: string | null;
  /** The place selected at first, when uncontrolled. Defaults to `null`. */
  defaultSelected?: string | null;
  /** Called with a place's id (or its name) when its name is pressed, selected already or not. */
  onLocationActivate?: (id: string) => void;
  /** The accessible name of the map's frame. Defaults to "Map". */
  mapLabel?: string;
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** A fallback for the places' actions without a `render`, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
