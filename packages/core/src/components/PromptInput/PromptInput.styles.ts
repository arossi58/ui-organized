import { cva } from "class-variance-authority";

/**
 * A composer for a chat: a textarea that grows with its text, attachments
 * above it, and a row of tools with the send button below. Enter sends and
 * Shift+Enter adds a line (`isPromptSubmitKey`); while a reply is on its way
 * the send button stops it. The auto-grow is core's `autosize`, from
 * `@ui-organized/core/chat`.
 */
export const promptInputStyles = cva("prompt-input");

/**
 * Where the conversation is: `ready` to send, a message `submitted` and
 * waiting, a reply `streaming` in, or the last one ended in an `error`. These
 * are the AI SDK's `useChat` statuses, so its `status` can be passed straight
 * through. `error` behaves as `ready`, so the reader can send again.
 */
export type PromptInputStatus = "ready" | "submitted" | "streaming" | "error";

/** The names and the row cap each library uses when the caller gives none. */
export const PROMPT_INPUT_DEFAULTS = {
  label: "Message",
  submitLabel: "Send",
  stopLabel: "Stop",
  maxRows: 8,
} as const;
