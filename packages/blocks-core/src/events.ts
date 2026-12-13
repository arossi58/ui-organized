/**
 * Events: what is coming up, as a row each beside a date block, or a card
 * each.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/events.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockEventsColumns, BlockEventsVariant } from "./content.js";
import type { BlockAlign } from "./layout.js";

/**
 * An Events block's root, on top of the section classes: rows or cards, and
 * whether the heading centres or starts at the edge.
 */
export const blockEventsStyles = cva("block-events", {
  variants: {
    variant: {
      list: "block-events--list",
      cards: "block-events--cards",
    } satisfies Record<BlockEventsVariant, string>,
    align: {
      start: "block-events--align-start",
      center: "block-events--align-center",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { variant: "list", align: "start" },
});

export type BlockEventsVariants = VariantProps<typeof blockEventsStyles>;

/** The Grid columns `cards` lay out at their widest: `columns`, or three. */
export function eventsColumns(columns?: BlockEventsColumns): BlockEventsColumns {
  return columns ?? 3;
}

/**
 * An event's key in a list: its `id`, then its `href`, then its title and its
 * date, because a talk given twice has one title and two dates.
 */
export function eventKey(event: {
  id?: string;
  href?: string;
  title?: unknown;
  date?: string;
  dateTime?: string;
}): string {
  if (event.id != null) return event.id;
  if (event.href != null) return event.href;
  const title = typeof event.title === "string" ? event.title : "";
  return `${title}\n${event.dateTime ?? event.date ?? ""}`;
}
