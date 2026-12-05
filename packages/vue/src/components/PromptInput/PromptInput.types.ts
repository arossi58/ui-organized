import type { PromptInputStatus } from "@ui-organized/core";

/**
 * Slots: `attachments`, above the textarea (files waiting to be sent, usually
 * Attachments), and `tools`, beside the send button at the start (buttons such
 * as attach or a model picker). Emits `update:modelValue` on every change and
 * with `''` once a message is sent, `submit` with the text when the reader
 * sends it, and `stop` when they press Stop.
 */
export interface PromptInputProps {
  /** The text, with `v-model`. */
  modelValue?: string;
  /** The text to start with, without `v-model`. */
  defaultValue?: string;
  /**
   * Where the conversation is: `ready`, a message `submitted`, a reply
   * `streaming`, or an `error`. The AI SDK's `useChat` statuses. While
   * `submitted` or `streaming`, the send button is Stop and Enter does nothing.
   * Defaults to 'ready'.
   */
  status?: PromptInputStatus;
  /** The textarea's accessible name. Defaults to 'Message'. */
  label?: string;
  placeholder?: string;
  /** The textarea's `name`, for a form that reads it. */
  name?: string;
  /** How many lines the textarea grows to before it scrolls. Defaults to 8. */
  maxRows?: number;
  /** The send button's accessible name. Defaults to 'Send'. */
  submitLabel?: string;
  /** The stop button's accessible name. Defaults to 'Stop'. */
  stopLabel?: string;
  disabled?: boolean;
}
