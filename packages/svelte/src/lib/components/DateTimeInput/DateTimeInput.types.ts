import type { HTMLInputAttributes } from "svelte/elements";
import type { ControlSize } from "@ui-organized/core";

/**
 * Props for DateTimeInput. Native datetime-local props (`min`, `max`, `step`,
 * `name`, `oninput`, …) are inherited; `type` is fixed to `"datetime-local"`.
 *
 * Spelled out rather than re-exporting the shared `DateFieldProps`, because
 * `svelte-package` resolves each component's prop type on its own and an
 * interface it cannot see means no `.d.ts` at all — silently.
 */
export interface DateTimeInputProps
  extends Omit<HTMLInputAttributes, "size" | "type" | "class" | "value"> {
  /** Accessible label text rendered above the control. */
  label?: string;
  /** Helper text rendered below the control. Hidden when an error is shown. */
  helperText?: string;
  /**
   * Error state. Pass a string to show an error message.
   * Pass `true` to mark the field invalid without a message.
   */
  error?: string | boolean;
  /** Size variant. Defaults to 'md'. */
  size?: ControlSize;
  /** The field's ISO value (`YYYY-MM-DDTHH:mm`). Bindable: `bind:value`. */
  value?: string;
  /** Initial ISO value for uncontrolled usage. */
  defaultValue?: string;
  class?: string;
  /**
   * BCP 47 locale for the calendar popover's month names, weekday headings
   * and day names, such as `"de-DE"`. When unset, the calendar follows the
   * nearest Ark `LocaleProvider`, else writes in `en-US`, so a server and a
   * browser agree. The native field's own text follows the browser.
   */
  locale?: string;
  /**
   * DOM element to portal the calendar popover into. Defaults to `document.body`.
   * Set this to a themed container when theme variables are scoped to a subtree
   * so the popover inherits them instead of the document defaults.
   */
  portalContainer?: HTMLElement | null;
}
