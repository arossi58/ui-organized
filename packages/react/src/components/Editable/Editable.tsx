import { useRef } from "react";
import { Editable as ArkEditable, useEditableContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { Button } from "../Button/index.js";
import { FieldError } from "../FieldError/index.js";
import { OMIT_ARIA, editableStyles, visuallyHiddenStyle } from "@ui-organized/core";
import type { EditableProps } from "./Editable.types.js";
import "@ui-organized/core/components/Editable/Editable.css";
import { useFocusModality } from "../../utils/useFocusModality.js";
import { MachineReset, useStartingValue } from "../../utils/useFormReset.js";

export function Editable({
  label,
  helperText,
  error,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  placeholder,
  size = "md",
  activationMode,
  submitMode,
  showControls = false,
  autoResize,
  maxLength,
  required,
  disabled,
  readOnly,
  name,
  className,
}: EditableProps) {
  useFocusModality();
  const isInvalid = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  const rootRef = useRef<HTMLDivElement>(null);
  const start = useStartingValue(value, defaultValue) ?? "";

  return (
    <ArkEditable.Root
      ref={rootRef}
      className={clsx(editableStyles({ size }), className)}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange && ((details) => onValueChange(details.value))}
      onValueCommit={onValueCommit && ((details) => onValueCommit(details.value))}
      placeholder={placeholder}
      activationMode={activationMode}
      submitMode={submitMode}
      autoResize={autoResize}
      maxLength={maxLength}
      invalid={isInvalid}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
    >
      {label && (
        <ArkEditable.Label className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </ArkEditable.Label>
      )}
      <ArkEditable.Area className="editable__area">
        <ArkEditable.Preview className="editable__preview" />
        {/* zag points the input at the label part whether or not one is
            rendered; with no label that reference dangles. */}
        {/* The input is the form's value, and Ark hides it while the preview
            shows, so an empty required one blocked the submit with no
            message. Visually hidden instead, the browser can focus it, and
            that focus opens it for typing, with the message on it. */}
        <ArkEditable.Context>
          {(api) => (
            <ArkEditable.Input
              className="editable__input"
              aria-labelledby={label ? undefined : OMIT_ARIA}
              {...(api.editing
                ? {}
                : {
                    hidden: false,
                    tabIndex: -1,
                    "aria-hidden": true,
                    style: { ...visuallyHiddenStyle, visibility: "visible" },
                    onFocus: () => api.edit(),
                  })}
            />
          )}
        </ArkEditable.Context>
      </ArkEditable.Area>
      {/* Ark keeps the edit trigger and the submit/cancel pair mounted in
          opposite states, so the row swaps without any local state here. */}
      {showControls && (
        <ArkEditable.Control className="editable__control">
          <ArkEditable.EditTrigger asChild>
            <Button intent="ghost" size={size} type="button">
              Edit
            </Button>
          </ArkEditable.EditTrigger>
          {/* Named "Save" by its text. zag labels it "submit", which replaces
              the name and fails WCAG 2.5.3 (label in name): a voice-control
              user saying "Save" reached nothing. */}
          <ArkEditable.SubmitTrigger asChild aria-label={OMIT_ARIA}>
            <Button intent="secondary" size={size} type="button">
              Save
            </Button>
          </ArkEditable.SubmitTrigger>
          <ArkEditable.CancelTrigger asChild>
            <Button intent="ghost" size={size} type="button">
              Cancel
            </Button>
          </ArkEditable.CancelTrigger>
        </ArkEditable.Control>
      )}
      {helperText && !isInvalid && <span className="field__description">{helperText}</span>}
      {isInvalid && errorMessage && <FieldError>{errorMessage}</FieldError>}
      <MachineReset
        useApi={useEditableContext}
        root={rootRef}
        onReset={(api) => {
          if (api.value !== start) api.setValue(start);
        }}
      />
    </ArkEditable.Root>
  );
}
