import type { ReactElement } from "react";
import { Input, Select, TextArea } from "@ui-organized/react";
import type { BlockContactFieldData } from "@ui-organized/blocks-core";

/** What a form says about one of its fields when it draws it. */
export interface BlockFieldState {
  /** The field's value now. */
  value: string;
  /** What is wrong with it, shown under the control. */
  error?: string;
  /** Whether the control takes no input, as while a form is sending. */
  disabled?: boolean;
  /** Runs with the new value whenever the reader changes it. */
  onValueChange: (value: string) => void;
}

/**
 * One field of a form built from data, as the library's own control: a Select,
 * a TextArea, or an Input of the field's type. Contact and Checkout share it,
 * so a field is drawn the same way in both.
 *
 * A function that returns the control, not a component: the control sits in
 * the caller's own tree, exactly where the caller wrote it.
 */
export function blockField(
  field: BlockContactFieldData,
  { value, error, disabled, onValueChange }: BlockFieldState,
): ReactElement {
  const shared = {
    label: field.label,
    helperText: field.description,
    error,
    required: field.required,
    name: field.name,
    placeholder: field.placeholder,
    disabled,
  };
  switch (field.type) {
    case "select":
      return (
        <Select
          {...shared}
          options={field.options ?? []}
          value={value}
          onValueChange={onValueChange}
        />
      );
    case "textarea":
      return (
        <TextArea
          {...shared}
          resize="vertical"
          autoComplete={field.autoComplete}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
        />
      );
    default:
      return (
        <Input
          {...shared}
          type={field.type ?? "text"}
          autoComplete={field.autoComplete}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
        />
      );
  }
}
