/**
 * PromptInput's keys and states, shared by all four libraries. Pure: the DOM
 * half, the textarea's auto-grow, is `autosize` in `@ui-organized/core/chat`.
 */

import type { PromptInputStatus } from "./components/PromptInput/PromptInput.styles.js";
import { isComposingKey } from "./keys.js";

/** The little of a keydown event the decision needs; core is built without the DOM lib. */
export interface PromptKeyEventLike {
  key: string;
  shiftKey: boolean;
  altKey: boolean;
  isComposing?: boolean;
  keyCode?: number;
}

/**
 * Enter sends: on its own, or with Ctrl or ⌘, as many chat apps also accept.
 * Shift+Enter and Alt+Enter are left to the textarea, which adds a line.
 *
 * An Enter that ends an IME composition (Japanese, Chinese, Korean input)
 * commits the text instead, so it never sends. Most browsers flag it with
 * `isComposing`; Safari clears that flag before the keydown, and only its
 * legacy `keyCode` of 229 gives it away.
 */
export function isPromptSubmitKey(event: PromptKeyEventLike): boolean {
  if (event.key !== "Enter") return false;
  if (isComposingKey(event)) return false;
  return !event.shiftKey && !event.altKey;
}

/** A reply is on its way, so the send button stops it instead. */
export function isPromptBusy(status: PromptInputStatus): boolean {
  return status === "submitted" || status === "streaming";
}

/** Whether the value can be sent: there is text, and nothing is in the way. */
export function canSubmitPrompt(
  value: string,
  status: PromptInputStatus,
  disabled = false,
): boolean {
  return !disabled && !isPromptBusy(status) && value.trim() !== "";
}

/** Anything a press should reach itself rather than handing focus to the textarea. */
const INTERACTIVE = "textarea, input, select, button, a[href], [tabindex], [contenteditable]";

/**
 * A press on the composer's own surface (its padding, the space beside the
 * tools) moves focus to the textarea, as a press on a text field does. A press
 * on a control in it (a tool, an attachment's remove button) is left alone.
 */
export function pressFocusesPrompt(target: unknown): boolean {
  const element = target as { closest?: (selector: string) => unknown } | null;
  return typeof element?.closest === "function" && !element.closest(INTERACTIVE);
}
