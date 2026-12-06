import { useState } from "react";
import { Field } from "@ark-ui/react";
import { clsx } from "clsx";
import { CONTROL_ICON_SIZE, passwordInputFieldStyles } from "@ui-organized/core";
import { Icon } from "../Icon/index.js";
import { FieldError } from "../FieldError/index.js";
import type { PasswordInputProps } from "./PasswordInput.types.js";
// Shares the Input field surface/state styling; InputAffix.css layers on the
// trailing show/hide toggle.
import "@ui-organized/core/components/Input/Input.css";
import "@ui-organized/core/components/Input/InputAffix.css";
import { glyph } from "../../icons/glyph.js";
import { useFocusModality } from "../../utils/useFocusModality.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";

/** A password field with a show/hide toggle. `ref` reaches the `<input>`. */
export const PasswordInput = /* @__PURE__ */ forwardRefNamed<HTMLInputElement, PasswordInputProps>(
  "PasswordInput",
  function PasswordInput(
    {
      label,
      helperText,
      error,
      size,
      required,
      showToggle = true,
      className,
      disabled,
      ...inputProps
    },
    ref,
  ) {
    useFocusModality();
    const isInvalid = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;
    const [visible, setVisible] = useState(false);

    return (
      <Field.Root
        className={clsx(passwordInputFieldStyles({ size }), className)}
        invalid={isInvalid}
      >
        {label && (
          <Field.Label className="field__label">
            {label}
            {required && <span className="field__required" aria-hidden="true" />}
          </Field.Label>
        )}
        <div className="input-affix">
          <Field.Input
            ref={ref}
            type={visible ? "text" : "password"}
            className={clsx(
              "field__control",
              showToggle && "field__control--affix-end",
            )}
            required={required}
            disabled={disabled}
            {...inputProps}
          />
          {showToggle && (
            <button
              type="button"
              className="input-affix__adornment input-affix__adornment--end input-affix__action"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
              disabled={disabled}
            >
              <Icon name={glyph(visible ? "eye-off" : "eye")} size={CONTROL_ICON_SIZE[size ?? "md"]} />
            </button>
          )}
        </div>
        {helperText && !isInvalid && (
          <Field.HelperText className="field__description">
            {helperText}
          </Field.HelperText>
        )}
        {isInvalid && errorMessage && (
          <Field.ErrorText asChild>
            <FieldError>{errorMessage}</FieldError>
          </Field.ErrorText>
        )}
      </Field.Root>
    );
  },
);
