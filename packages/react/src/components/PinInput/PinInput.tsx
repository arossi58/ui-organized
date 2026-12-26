import { useRef, type KeyboardEvent } from "react";
import { PinInput as ArkPinInput, usePinInputContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { FieldError } from "../FieldError/index.js";
import { OMIT_ARIA, pinInputBackspace, pinInputStyles } from "@ui-organized/core";
import type { PinInputProps } from "./PinInput.types.js";
import "@ui-organized/core/components/PinInput/PinInput.css";
import { useFocusModality } from "../../utils/useFocusModality.js";
import { MachineReset, useStartingValue } from "../../utils/useFormReset.js";

const DEFAULT_LENGTH = 4;

/** The machine models the value as one string per cell; the public API is the
 *  whole code as a single string. Same boundary coercion `Select` does for
 *  `string ↔ string[]`, for the same reason: the array is an implementation
 *  detail of the parts, not something a caller should have to assemble. */
function toCells(value: string | undefined, length: number): string[] | undefined {
  if (value == null) return undefined;
  return Array.from({ length }, (_, i) => value[i] ?? "");
}

export function PinInput({
  label,
  helperText,
  error,
  length = DEFAULT_LENGTH,
  size,
  variant,
  value,
  defaultValue,
  onValueChange,
  onValueComplete,
  type = "numeric",
  mask,
  otp,
  placeholder,
  blurOnComplete,
  required,
  disabled,
  readOnly,
  name,
  className,
}: PinInputProps) {
  useFocusModality();
  const isInvalid = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  const rootRef = useRef<HTMLDivElement>(null);
  const start = useStartingValue(value, defaultValue) ?? "";

  return (
    <ArkPinInput.Root
      ref={rootRef}
      className={clsx(pinInputStyles({ size, variant }), className)}
      count={length}
      value={toCells(value, length)}
      defaultValue={toCells(defaultValue, length)}
      onValueChange={onValueChange && ((details) => onValueChange(details.value.join("")))}
      onValueComplete={onValueComplete && ((details) => onValueComplete(details.value.join("")))}
      type={type}
      mask={mask}
      otp={otp}
      placeholder={placeholder}
      blurOnComplete={blurOnComplete}
      invalid={isInvalid}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
    >
      {label && (
        <ArkPinInput.Label className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </ArkPinInput.Label>
      )}
      <PinInputCells length={length} labelled={!!label} readOnly={readOnly} />
      {helperText && !isInvalid && <span className="field__description">{helperText}</span>}
      {isInvalid && errorMessage && <FieldError>{errorMessage}</FieldError>}
      <ArkPinInput.HiddenInput />
      <MachineReset
        useApi={usePinInputContext}
        root={rootRef}
        onReset={(api) => {
          if (api.valueAsString === start) return;
          if (start) api.setValue(toCells(start, length)!);
          else api.clearValue();
        }}
      />
    </ArkPinInput.Root>
  );
}

/**
 * The cells, and what Backspace does in them (see `pinInputBackspace` in core):
 * blank a cell with a digit and stay, or from an empty one move back and blank
 * that. zag splices the cell out and moves back instead, so correcting the last
 * digit put the next one in the wrong place (#307).
 *
 * In the capture phase, so it runs before zag's handler on the cell, which
 * returns early on an event that has already been handled. Split out because
 * the machine is only reachable below `PinInput.Root`.
 */
function PinInputCells({
  length,
  labelled,
  readOnly,
}: {
  length: number;
  labelled: boolean;
  readOnly?: boolean;
}) {
  const pin = usePinInputContext();
  const onKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Backspace" || readOnly || event.nativeEvent.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const cell = event.target as HTMLElement;
    const index = Number(cell.getAttribute("data-index"));
    if (!Number.isInteger(index)) return;
    event.preventDefault();
    const step = pinInputBackspace(pin.value, index);
    if (!step) return;
    if (step.focus !== index) {
      event.currentTarget.querySelector<HTMLElement>(`[data-index="${step.focus}"]`)?.focus();
    }
    pin.setValueAtIndex(step.clear, "");
  };
  return (
    // zag names the group by the label part whether or not one is rendered;
    // with no label that reference dangles.
    <ArkPinInput.Control
      className="pin-input__control"
      aria-labelledby={labelled ? undefined : OMIT_ARIA}
      onKeyDownCapture={onKeyDownCapture}
    >
      {Array.from({ length }, (_, index) => (
        <ArkPinInput.Input key={index} index={index} className="pin-input__cell" />
      ))}
    </ArkPinInput.Control>
  );
}
