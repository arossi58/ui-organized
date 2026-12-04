import { Field } from "@ark-ui/react";
import { clsx } from "clsx";
import { textAreaFieldStyles } from "@ui-organized/core";
import { FieldError } from "../FieldError/index.js";
import type { TextAreaProps } from "./TextArea.types.js";
// Shares the Input field surface/state styling; TextArea.css layers on the
// multi-line specifics (min-height, resize).
import "@ui-organized/core/components/Input/Input.css";
import "@ui-organized/core/components/TextArea/TextArea.css";
import { useFocusModality } from "../../utils/useFocusModality.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";

/** A multi-line text field. `ref` reaches the `<textarea>`. */
export const TextArea = /* @__PURE__ */ forwardRefNamed<HTMLTextAreaElement, TextAreaProps>(
  "TextArea",
  function TextArea(
    {
      label,
      helperText,
      error,
      size,
      resize = "both",
      required,
      className,
      ...textareaProps
    },
    ref,
  ) {
    useFocusModality();
    const isInvalid = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;

    return (
      <Field.Root
        className={clsx(textAreaFieldStyles({ size }), className)}
        invalid={isInvalid}
      >
        {label && (
          <Field.Label className="field__label">
            {label}
            {required && <span className="field__required" aria-hidden="true" />}
          </Field.Label>
        )}
        <Field.Textarea
          ref={ref}
          className="field__control textarea-field__control"
          required={required}
          data-resize={resize}
          {...textareaProps}
        />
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
