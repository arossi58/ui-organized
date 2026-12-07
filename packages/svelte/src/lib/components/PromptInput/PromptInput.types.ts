import type { Snippet } from "svelte";
import type { HTMLFormAttributes } from "svelte/elements";
import type { PromptInputStatus } from "@ui-organized/core";

export interface PromptInputProps extends Omit<HTMLFormAttributes, "class" | "name"> {
  /** The text. Bind it (`bind:value`) to read or set it; unbound, it's where the field starts. */
  value?: string;
  /** Called on every change, and with `''` once a message is sent. */
  onValueChange?: (value: string) => void;
  /**
   * Called with the text when the reader sends it, by Enter or the send button.
   * Blank text is never sent. The field clears itself afterwards.
   */
  onSubmit?: (value: string) => void;
  /** Called when the reader presses Stop while a reply is on its way. */
  onStop?: () => void;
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
  /** Above the textarea: files waiting to be sent, usually Attachments. */
  attachments?: Snippet;
  /** Beside the send button, at the start: buttons such as attach or a model picker. */
  tools?: Snippet;
  class?: string;
}
