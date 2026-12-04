import { cva, type VariantProps } from "class-variance-authority";

/**
 * `default` is plain text, `border` the text in an outlined pill, `separator`
 * the text between two rules, for a date that splits a log.
 */
export type MarkerVariant = "default" | "border" | "separator";

/** Where the marker sits in the log: `center` for events and dates, `start` for the other party's state. */
export type MarkerAlign = "start" | "center" | "end";

/**
 * A line in a conversation that isn't a message: a date, an event ("Riley set
 * status to Pending") or a state ("Jordan is typing", "Thinking"). `pending`
 * shimmers the text while the state lasts.
 */
export const markerStyles = cva("marker", {
  variants: {
    variant: {
      default: "marker--default",
      border: "marker--border",
      separator: "marker--separator",
    },
    align: {
      start: "marker--start",
      center: "marker--center",
      end: "marker--end",
    },
    pending: {
      true: "marker--pending",
    },
  },
  defaultVariants: { variant: "default", align: "center" },
});

export type MarkerVariants = VariantProps<typeof markerStyles>;

/** The type class the marker's content takes. */
export const MARKER_TEXT_CLASS = "text-default-caption";

/** The icon renders at 16px. */
export const MARKER_ICON_SIZE = 16;
