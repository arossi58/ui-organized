import type { BubbleVariant, MessageAlign } from "@ui-organized/core";

/** Slots: `avatar`, `header`, `footer`, and the default slot for the content. */
export interface MessageProps {
  /**
   * `start` for the other party, `end` for your own messages. Inside a
   * MessageGroup it defaults to the group's. Defaults to 'start'.
   */
  align?: MessageAlign;
}

/** Slots: `avatar` (drawn once, beside the last message), `header` (once, above the first), and the Messages. */
export interface MessageGroupProps {
  /** The side every Message in the group sits on. Defaults to 'start'. */
  align?: MessageAlign;
}

/** Slots: `reactions`, and the default slot for the text. */
export interface BubbleProps {
  /**
   * `neutral` for the other party, `brand` for your own, `outline`, `ghost`
   * (unfilled, full width, for an assistant's long replies) or `error` for a
   * message that failed. Defaults to 'neutral'.
   */
  variant?: BubbleVariant;
  /** Which way the bubble points. Defaults to the Message's side, or 'start'. */
  align?: MessageAlign;
}
