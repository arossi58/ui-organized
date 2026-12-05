import { cva, type VariantProps } from "class-variance-authority";

/** Which side of the conversation a message sits on: `start` for the other party, `end` for you. */
export type MessageAlign = "start" | "end";

/**
 * One turn in a conversation: an avatar beside a column holding a header (the
 * author and the time), the content (usually Bubbles) and a footer (actions).
 * `end` puts the avatar at the inline end and lines the column up with it.
 */
export const messageStyles = cva("message", {
  variants: {
    align: {
      start: "message--start",
      end: "message--end",
    },
  },
  defaultVariants: { align: "start" },
});

export type MessageVariants = VariantProps<typeof messageStyles>;

/**
 * Consecutive messages from one sender. The avatar is drawn once, beside the
 * last of them, and the header once, above the first. The Messages inside take
 * the group's side and draw no avatar of their own.
 */
export const messageGroupStyles = cva("message-group", {
  variants: {
    align: {
      start: "message-group--start",
      end: "message-group--end",
    },
  },
  defaultVariants: { align: "start" },
});

export type MessageGroupVariants = VariantProps<typeof messageGroupStyles>;

export type BubbleVariant = "neutral" | "brand" | "outline" | "ghost" | "error";

/**
 * A message's text in a filled shape. The corner nearest the sender is tighter,
 * so a bubble points at whoever said it. `ghost` is unfilled and runs the full
 * width, for an assistant's long replies.
 */
export const bubbleStyles = cva("bubble", {
  variants: {
    variant: {
      neutral: "bubble--neutral",
      brand: "bubble--brand",
      outline: "bubble--outline",
      ghost: "bubble--ghost",
      error: "bubble--error",
    },
    align: {
      start: "bubble--start",
      end: "bubble--end",
    },
  },
  defaultVariants: { variant: "neutral", align: "start" },
});

export type BubbleVariants = VariantProps<typeof bubbleStyles>;

/** The type class each part takes. */
export const MESSAGE_TEXT_CLASS = {
  header: "text-default-caption",
  footer: "text-default-caption",
  bubble: "text-default-body-small",
} as const;
