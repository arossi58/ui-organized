import { useEffect, useRef, useState } from "react";
import type * as React from "react";
import { Field, Popover as ArkPopover } from "@ark-ui/react";
import { clsx } from "clsx";
import { CONTROL_ICON_SIZE, inputFieldStyles } from "@ui-organized/core";
import { Button } from "../Button/index.js";
import { Icon } from "../Icon/index.js";
import { FieldError } from "../FieldError/index.js";
import { CalendarGrid } from "../Calendar/CalendarGrid.js";
import { parseISODate, toISODate, todayYMD, type YMD } from "@ui-organized/core";
import { popupControls } from "@ui-organized/core";
import { openDatePicker } from "./openDatePicker.js";
import { setNativeInputValue } from "./setNativeInputValue.js";
import { useCoarsePointer } from "./useCoarsePointer.js";
import { DatePopover, datePopoverPositioning } from "./DatePopover.js";
import { useContainedPositioning } from "../../preview/useOverlayPortal.js";
import type { DateFieldBaseProps } from "./DateFieldBase.types.js";
// Shares the Input field surface/state styling; InputAffix.css supplies the
// leading calendar button and hides the native picker chrome.
import "@ui-organized/core/components/Input/Input.css";
import "@ui-organized/core/components/Input/InputAffix.css";
import { glyph } from "../../icons/glyph.js";
import { useFocusModality } from "../../utils/useFocusModality.js";
import { useComposedRefs } from "../../utils/composeRefs.js";
import { forwardRefNamed } from "../../utils/forwardRefNamed.js";
import { useNativeInputReset, useStartingValue } from "../../utils/useFormReset.js";

function splitDateTime(value: string): { date: string; time: string } {
  const [date = "", time = ""] = value.split("T");
  return { date, time };
}

/**
 * Shared single date/time field used by DateInput and DateTimeInput.
 *
 * The native `<input>` keeps full functionality (typing, value, min/max). The
 * leading calendar button opens the DS-styled calendar popover on fine pointers
 * (mouse), or the OS-native picker on touch devices. For datetime the popover
 * adds a time field beneath the calendar.
 *
 * `ref` reaches the native `<input>`, beside the field's own ref, which the
 * calendar writes through.
 */
export const DateFieldBase = /* @__PURE__ */ forwardRefNamed<HTMLInputElement, DateFieldBaseProps>(
  "DateFieldBase",
  function DateFieldBase(
    {
      type,
      pickerLabel,
      label,
      helperText,
      error,
      size,
      required,
      className,
      disabled,
      value,
      defaultValue,
      onChange,
      min,
      max,
      portalContainer,
      locale,
      ...inputProps
    },
    ref,
  ) {
    useFocusModality();
    const isInvalid = !!error;
    const errorMessage = typeof error === "string" ? error : undefined;
    const isDateTime = type === "datetime-local";
    const containedPositioning = useContainedPositioning();

    const coarse = useCoarsePointer();
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const composedRef = useComposedRefs(inputRef, ref);
    const fieldRef = useRef<HTMLDivElement>(null);
    const activeDayRef = useRef<HTMLButtonElement | null>(null);

    // Track the value so the calendar mirrors typed edits and can write back.
    const isControlled = value !== undefined;
    const [internalValue, setInternalValue] = useState(() =>
      String((isControlled ? value : defaultValue) ?? ""),
    );
    useEffect(() => {
      if (isControlled) setInternalValue(String(value ?? ""));
    }, [isControlled, value]);
    // A form reset brings back the starting value, controlled or not, and
    // reports it through onChange like an edit.
    const start = useStartingValue(value, defaultValue);
    useNativeInputReset(inputRef, start === undefined ? undefined : String(start));

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) setInternalValue(event.target.value);
      onChange?.(event);
    };

    const minStr = typeof min === "string" ? min : undefined;
    const maxStr = typeof max === "string" ? max : undefined;
    const { date: datePart, time: timePart } = splitDateTime(internalValue);

    const handleDaySelect = (day: YMD) => {
      const iso = toISODate(day);
      if (isDateTime) {
        setNativeInputValue(inputRef.current, `${iso}T${timePart || "00:00"}`);
        // Keep the popover open so the time can still be set.
      } else {
        setNativeInputValue(inputRef.current, iso);
        setOpen(false);
      }
    };

    const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const day = datePart || toISODate(todayYMD());
      setNativeInputValue(inputRef.current, `${day}T${event.target.value}`);
    };

    const control = (
      <Field.Input
        ref={composedRef}
        type={type}
        className="field__control field__control--affix-start"
        // Native date/time inputs are never `:placeholder-shown`; flag the empty
        // state so the mm/dd/yyyy chrome renders in the placeholder color.
        data-empty={internalValue ? undefined : true}
        required={required}
        disabled={disabled}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        min={min}
        max={max}
        {...inputProps}
      />
    );

    return (
      <Field.Root className={clsx(inputFieldStyles({ size }), className)} invalid={isInvalid}>
        {label && (
          <Field.Label className="field__label">
            {label}
            {required && <span className="field__required" aria-hidden="true" />}
          </Field.Label>
        )}

        {coarse ? (
          <div className="input-affix" ref={fieldRef}>
            <button
              type="button"
              className="input-affix__adornment input-affix__adornment--start input-affix__action"
              onClick={() => openDatePicker(inputRef.current)}
              disabled={disabled}
              aria-label={pickerLabel}
            >
              <Icon name={glyph("calendar")} size={CONTROL_ICON_SIZE[size ?? "md"]} />
            </button>
            {control}
          </div>
        ) : (
          <ArkPopover.Root
            open={open}
            onOpenChange={(details) => setOpen(details.open)}
            positioning={datePopoverPositioning(fieldRef, containedPositioning)}
            initialFocusEl={() => activeDayRef.current}
          >
            <div className="input-affix" ref={fieldRef}>
              <ArkPopover.Trigger asChild {...popupControls(open)}>
                <button
                  type="button"
                  className="input-affix__adornment input-affix__adornment--start input-affix__action"
                  disabled={disabled}
                  aria-label={pickerLabel}
                >
                  <Icon name={glyph("calendar")} size={CONTROL_ICON_SIZE[size ?? "md"]} />
                </button>
              </ArkPopover.Trigger>
              {control}
            </div>
            <DatePopover container={portalContainer} label={pickerLabel}>
              <CalendarGrid
                mode="single"
                value={parseISODate(datePart)}
                min={parseISODate(minStr)}
                max={parseISODate(maxStr)}
                locale={locale}
                onSelect={handleDaySelect}
                activeDayRef={activeDayRef}
              />
              {isDateTime && (
                <div className="date-popover__footer">
                  <input
                    type="time"
                    className="field__control date-popover__time"
                    data-empty={timePart ? undefined : true}
                    value={timePart}
                    onChange={handleTimeChange}
                    aria-label="Time"
                  />
                  <Button
                    type="button"
                    intent="primary"
                    size="md"
                    className="date-popover__done"
                    onClick={() => setOpen(false)}
                  >
                    Done
                  </Button>
                </div>
              )}
            </DatePopover>
          </ArkPopover.Root>
        )}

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
