import type { ReactElement } from "react";
import { FieldError, Input, PasswordInput, PinInput, Select, TextArea } from "@ui-organized/react";
import {
  authCodeLength,
  type BlockAuthFieldData,
  type BlockContactFieldData,
} from "@ui-organized/blocks-core";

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
  /** A `code` field only: runs with the value once every box is filled. */
  onValueComplete?: (value: string) => void;
}

/**
 * One field of a form built from data, as the library's own control: a Select,
 * a TextArea, a PasswordInput, a PinInput, or an Input of the field's type.
 * Contact, Checkout and AuthForm share it, so a field is drawn the same way in
 * all three.
 *
 * A function that returns the control, not a component: the control sits in
 * the caller's own tree, exactly where the caller wrote it.
 */
export function blockField(
  field: BlockContactFieldData | BlockAuthFieldData,
  { value, error, disabled, onValueChange, onValueComplete }: BlockFieldState,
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
    case "password":
      return (
        <PasswordInput
          {...shared}
          autoComplete={field.autoComplete}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
        />
      );
    case "code":
      // The boxes take digits, and are marked as a one-time code for autofill
      // when the field's token says so: PinInput has no `autoComplete` of its
      // own. Nor does it tie its error to its boxes, so the block draws the
      // message itself, as an alert: it is said when it arrives, which is when
      // focus lands on the first box.
      return (
        <>
          <PinInput
            {...shared}
            error={error != null && error !== ""}
            length={authCodeLength(field)}
            otp={field.autoComplete === "one-time-code"}
            value={value}
            onValueChange={onValueChange}
            onValueComplete={onValueComplete}
          />
          <FieldError role="alert">{error}</FieldError>
        </>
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
