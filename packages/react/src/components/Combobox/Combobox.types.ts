import type { FormValue } from "@ui-organized/core";
export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface ComboboxBaseProps {
  /** Selectable options. The list filters against each option's `label`. */
  options: ComboboxOption[];
  /** Controlled open state of the dropdown. */
  open?: boolean;
  /** Initial open state for uncontrolled usage. */
  defaultOpen?: boolean;
  /** Callback fired when the dropdown opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder shown in the search input when nothing is selected. */
  placeholder?: string;
  /** Accessible label rendered above the control. */
  label?: string;
  /** Helper text rendered below the control. Hidden when an error is shown. */
  helperText?: string;
  /**
   * Error state. Pass a string to show an error message.
   * Pass `true` to mark the field invalid without a message.
   */
  error?: string | boolean;
  /** Size variant. Defaults to 'md'. */
  size?: "sm" | "md" | "lg";
  /** Whether the field should ignore user interaction. */
  disabled?: boolean;
  /** Name attribute for form submission. */
  name?: string;
  /**
   * What the form receives on submit. `"text"`, the default, sends what the
   * input shows, the chosen option's label (`Canada`); `"data"` sends the
   * option's value (`ca`), or an empty value for none. Multiple mode always
   * sends one value per choice. `"data"` becomes the default in 7.0.
   * @default "text"
   */
  formValue?: FormValue;
  /** Whether a value is required for form submission. */
  required?: boolean;
  className?: string;
  /** Message shown when no option matches the query. */
  emptyMessage?: string;
  /**
   * The most matches the list draws at once. Defaults to 100. Past it, the
   * list ends with `moreMessage` and typing narrows the rest; a chosen option
   * is drawn even when it falls past the cap. `Infinity` draws every match,
   * which slows opening once there are thousands. For lists that large,
   * filter on the server instead.
   */
  limit?: number;
  /**
   * The row after a capped list, shown while some matches are not drawn.
   * @default `Keep typing to see more results.`
   */
  moreMessage?: string;
  /** DOM element to portal the dropdown into. Defaults to `document.body`. */
  portalContainer?: HTMLElement | null;
}

/** One choice. The default. */
export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  /** Controlled selected value; with `multiple`, the selected values. */
  value?: string;
  /** Initial selected value for uncontrolled usage; with `multiple`, the initial values. */
  defaultValue?: string;
  /** Called with the selected option's value (empty string when cleared); with `multiple`, with every selected value. */
  onValueChange?: (value: string) => void;
}

/**
 * Any number of choices, shown as tags before the text box, with a "+N" for
 * those that do not fit and a button that clears them all. Picking clears the
 * query and keeps the list open; Backspace in an empty box removes the last
 * value. Each value is submitted as its own hidden input named `name`.
 */
export interface ComboboxMultipleProps extends ComboboxBaseProps {
  /**
   * Any number of choices, as tags before the text box. `value`,
   * `defaultValue` and `onValueChange` then take `string[]`.
   */
  multiple: true;
  /** Controlled selected values. */
  value?: string[];
  /** Initial selected values for uncontrolled usage. */
  defaultValue?: string[];
  /** Callback fired when the selection changes. */
  onValueChange?: (value: string[]) => void;
  /** The clear-all button's accessible name. Defaults to "Clear all". */
  clearLabel?: string;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;
