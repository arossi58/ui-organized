import * as React from "react";
import { NumberInput, Field, useLocaleContext } from "@ark-ui/react";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  createNumberFieldText,
  numberFieldStyles,
  numberFormValue,
  numberText,
} from "@ui-organized/core";
import { Icon } from "../Icon/index.js";
import { FieldError } from "../FieldError/index.js";
import type { NumberFieldProps } from "./NumberField.types.js";
import "@ui-organized/core/components/NumberField/NumberField.css";
import { glyph } from "../../icons/glyph.js";
import { useFocusModality } from "../../utils/useFocusModality.js";

export function NumberField({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step,
  format,
  placeholder,
  label,
  helperText,
  error,
  size,
  disabled,
  readOnly,
  required,
  name,
  formValue = "text",
  id,
  className,
}: NumberFieldProps) {
  useFocusModality();
  const reactId = React.useId();
  const fieldId = id ?? reactId;
  const isInvalid = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  // Ark reads the value as text typed in the field's locale and format, the
  // locale zag takes from the nearest LocaleProvider. So it is written that way.
  const { locale } = useLocaleContext();
  const [controlledText] = React.useState(createNumberFieldText);

  return (
    <Field.Root
      className={clsx(numberFieldStyles({ size }), className)}
      invalid={isInvalid}
      disabled={disabled}
    >
      {label && (
        <Field.Label htmlFor={fieldId} className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </Field.Label>
      )}
      <NumberInput.Root
        ids={{ input: fieldId }}
        value={value === undefined ? undefined : controlledText.text(value, locale, format)}
        defaultValue={defaultValue != null ? numberText(defaultValue, locale, format) : undefined}
        onValueChange={(details) => {
          controlledText.report(details.value, details.valueAsNumber, locale, format);
          onValueChange?.(details.value === "" ? null : details.valueAsNumber);
        }}
        min={min}
        max={max}
        step={step}
        formatOptions={format}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        name={formValue === "data" ? undefined : name}
      >
        <NumberInput.Control className="number-field__group">
          <NumberInput.DecrementTrigger className="number-field__stepper" aria-label="Decrease">
            <Icon name={glyph("minus")} size={CONTROL_ICON_SIZE[size ?? "md"]} />
          </NumberInput.DecrementTrigger>
          <NumberInput.Input
            className="field__control number-field__input"
            placeholder={placeholder}
          />
          <NumberInput.IncrementTrigger className="number-field__stepper" aria-label="Increase">
            <Icon name={glyph("plus")} size={CONTROL_ICON_SIZE[size ?? "md"]} />
          </NumberInput.IncrementTrigger>
        </NumberInput.Control>
        {/* The field keeps `required`; the number goes in its own entry. */}
        {formValue === "data" && name && (
          <NumberInput.Context>
            {(api) => (
              <input
                type="hidden"
                name={name}
                value={numberFormValue(api.valueAsNumber)}
                disabled={disabled}
              />
            )}
          </NumberInput.Context>
        )}
      </NumberInput.Root>
      {helperText && !isInvalid && (
        <Field.HelperText className="field__description">{helperText}</Field.HelperText>
      )}
      {isInvalid && errorMessage && (
        <Field.ErrorText asChild>
          <FieldError>{errorMessage}</FieldError>
        </Field.ErrorText>
      )}
    </Field.Root>
  );
}
