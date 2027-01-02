import type { ControlSize } from "@ui-organized/core";

/**
 * Props for DateTimeInput. `type` is fixed to `"datetime-local"`; every other
 * native input attribute (`name`, `step`, `placeholder`, …) falls through
 * `$attrs` onto the control.
 *
 * Written out rather than re-exporting the shared `DateFieldProps`, because a
 * component's own prop list is what `defineProps<T>()` compiles into runtime
 * declarations — and that list is the thing a consumer reads.
 */
export interface DateTimeInputProps {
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
  /** Marks the control required and shows the required indicator. */
  required?: boolean;
  /** Disables the control and its picker button. */
  disabled?: boolean;
  /** The field's ISO value (`YYYY-MM-DDTHH:mm`). Use `v-model` for two-way binding. */
  modelValue?: string;
  /** Initial ISO value for uncontrolled usage. */
  defaultValue?: string;
  /** Earliest selectable date (ISO `YYYY-MM-DDTHH:mm`). */
  min?: string;
  /** Latest selectable date (ISO `YYYY-MM-DDTHH:mm`). */
  max?: string;
  /**
   * BCP 47 locale for the calendar popover's month names, weekday headings
   * and day names, such as `"de-DE"`. When unset, the calendar follows the
   * nearest Ark `LocaleProvider`, else writes in `en-US`, so a server and a
   * browser agree. The native field's own text follows the browser.
   */
  locale?: string;
  /**
   * DOM element to teleport the calendar popover into. Defaults to `body`.
   * Set this to a themed container when theme variables are scoped to a subtree
   * so the popover inherits them instead of the document defaults.
   */
  portalContainer?: HTMLElement | null;
}
