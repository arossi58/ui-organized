import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { MessageScrollerPosition } from "@ui-organized/core";

export interface MessageScrollerProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** The scrolling region's accessible name. Defaults to 'Messages'. */
  label?: string;
  /**
   * A reply is still arriving. The log is `aria-busy` meanwhile, so a screen
   * reader reads the message once it's whole rather than token by token.
   */
  streaming?: boolean;
  /**
   * Follow new messages while the reader is at the newest. Scrolling up stops
   * it; scrolling back down, or the jump button, starts it again. Defaults to true.
   */
  autoScroll?: boolean;
  /** Where the log opens: at the newest message (`end`) or the oldest (`start`). Read once. Defaults to 'end'. */
  defaultPosition?: MessageScrollerPosition;
  /** The button back to the newest message. Defaults to 'Jump to latest'. */
  jumpLabel?: string;
  /** Called when the log reaches its newest message, or leaves it. */
  onAtEndChange?: (atEnd: boolean) => void;
  /** The messages: Messages, Markers, anything. */
  children?: Snippet;
  class?: string;
}
