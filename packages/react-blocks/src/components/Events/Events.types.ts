import type { ReactElement, ReactNode } from "react";
import type {
  BlockEventData,
  BlockEventsColumns,
  BlockEventsVariant,
} from "@ui-organized/blocks-core";
import type {
  BlockAlign,
  BlockHeadingProps,
  BlockLink,
  BlockSectionProps,
  RenderLink,
} from "../../types.js";

/** One event. */
export interface EventItem
  extends
    Omit<BlockEventData, "title" | "description" | "action">,
    Pick<BlockLink, "render" | "onClick"> {
  /** A stable key. Defaults to the href, then the title and the date. */
  id?: string;
  /** The event's name. With a link, it is the link's name. */
  title: ReactNode;
  /** A sentence or two on the event. */
  description?: ReactNode;
  /**
   * Where the event's page lives. Makes the whole row or card one link, named
   * by the title. Ignored when `render` is set; give the element its own.
   */
  href?: string;
  /**
   * The button beside or under the event, such as "Register". It stays its
   * own button inside a linked event.
   */
  action?: BlockLink;
}

export interface EventsProps extends BlockSectionProps, BlockHeadingProps {
  /** The events, in the order to show them. The block doesn't sort them. */
  events: EventItem[];
  /**
   * `list` gives each event a row beside its date block, with its action at
   * the row's end. `cards` puts each in a Card, with its picture on top and
   * the date block over the picture's corner. Defaults to `list`.
   */
  variant?: BlockEventsVariant;
  /**
   * `cards` only: the columns at the widest, one across at first and stepped
   * as Grid steps them. Defaults to 3.
   */
  columns?: BlockEventsColumns;
  /** Whether the heading and the footer centre or start at the edge. Defaults to `start`. */
  align?: BlockAlign;
  /** Shown in place of the list when `events` is empty, such as a line or an EmptyState. */
  noEvents?: ReactNode;
  /** Under the list, such as a link to past events. */
  footer?: ReactNode;
  /** Renders an event's link and its action when they have no `render` of their own, such as a router `<Link>`. */
  renderLink?: RenderLink;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
