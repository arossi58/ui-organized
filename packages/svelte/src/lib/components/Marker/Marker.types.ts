import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";
import type { MarkerAlign, MarkerVariant } from "@ui-organized/core";
import type { IconName } from "../Icon/Icon.types.js";
import type { IconComponent } from "../../icons/registry.js";

export interface MarkerProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /**
   * `default` is plain text, `border` the text in an outlined pill and
   * `separator` the text between two rules, for a date that splits a log.
   * Defaults to 'default'.
   */
  variant?: MarkerVariant;
  /**
   * Where the content sits: `center` for events and dates, `start` or `end`
   * for one side's state, such as "Jordan is typing". Defaults to 'center'.
   */
  align?: MarkerAlign;
  /**
   * An icon before the text: the icon's native name in the active library or
   * an icon component. It's decorative, so the text says it all.
   */
  icon?: IconName | IconComponent;
  /**
   * Announce changes to the text, as `role="status"`. Leave it off inside a
   * `role="log"`, which already announces what's added to it.
   */
  live?: boolean;
  /** Shimmer the text while the state lasts, such as "Thinking". Plain text with reduced motion. */
  pending?: boolean;
  children?: Snippet;
  class?: string;
}
