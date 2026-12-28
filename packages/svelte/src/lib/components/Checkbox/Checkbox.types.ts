export interface CheckboxProps {
  /** Whether the checkbox is currently checked. Bindable: `bind:checked`. */
  checked?: boolean;
  /** Initial checked state for uncontrolled usage. */
  defaultChecked?: boolean;
  /** Callback fired when checked state changes. */
  onCheckedChange?: (checked: boolean) => void;
  /** Label text rendered beside the checkbox. */
  label?: string;
  /**
   * Whether the checkbox is in an indeterminate state.
   *
   * Drawn from the first render, server included, but announced only once the
   * page's script has run: browsers read it from the input's `indeterminate`
   * property, which no attribute can set, and they ignore `aria-checked` on a
   * native checkbox. Until then a screen reader hears "not checked".
   */
  indeterminate?: boolean;
  /** Whether the checkbox should ignore user interaction. */
  disabled?: boolean;
  /** Whether the checkbox is required for form submission. */
  required?: boolean;
  /** Name attribute for form submission. */
  name?: string;
  /** ID for the input element. */
  id?: string;
  class?: string;
  /** Accessible name when the checkbox is rendered without a visible `label`. */
  "aria-label"?: string;
}
