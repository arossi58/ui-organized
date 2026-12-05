import type * as React from "react";
import type { PromptInputStatus } from "@ui-organized/core";

export interface PromptInputProps extends Omit<
  React.FormHTMLAttributes<HTMLFormElement>,
  "onSubmit" | "defaultValue" | "name"
> {
  /** The text, when you control it. Pair with `onValueChange`. */
  value?: string;
  /** The text to start with, when you don't. */
  defaultValue?: string;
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
   * `streaming`, or an `error`. The AI SDK's `useChat` statuses, so its `status`
   * can be passed straight through. While `submitted` or `streaming`, the send
   * button is Stop and Enter does nothing. Defaults to 'ready'.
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
  attachments?: React.ReactNode;
  /** Beside the send button, at the start: buttons such as attach or a model picker. */
  tools?: React.ReactNode;
}
