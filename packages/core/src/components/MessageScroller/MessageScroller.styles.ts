import { cva } from "class-variance-authority";

/**
 * A scrolling chat log that keeps to the newest message while the reader is
 * there, and offers a button back to it once they've scrolled away. The
 * behaviour is core's `createStickToBottom`, from `@ui-organized/core/chat`.
 */
export const messageScrollerStyles = cva("message-scroller");

/** The names each library gives the viewport and the jump button when the caller doesn't. */
export const MESSAGE_SCROLLER_DEFAULTS = {
  label: "Messages",
  jumpLabel: "Jump to latest",
} as const;

/** Where the log opens: at the newest message (`end`) or the oldest (`start`). */
export type MessageScrollerPosition = "start" | "end";
