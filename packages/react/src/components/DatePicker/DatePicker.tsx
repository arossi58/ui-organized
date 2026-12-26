import { useMemo, useRef } from "react";
import {
  DatePicker as ArkDatePicker,
  Portal,
  parseDate,
  useDatePickerContext,
} from "@ark-ui/react";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { FieldError } from "../FieldError/index.js";
import {
  CONTROL_ICON_SIZE,
  dateFormValues,
  datePickerStyles,
  type ControlSize,
} from "@ui-organized/core";
import type { DatePickerProps } from "./DatePicker.types.js";
import "@ui-organized/core/components/DatePicker/DatePicker.css";
import { useContainedPositioning, useOverlayPortal } from "../../preview/useOverlayPortal.js";
import { glyph } from "../../icons/glyph.js";
import { MachineReset, useStartingValue } from "../../utils/useFormReset.js";

/** Weekday header and navigation glyphs stay one step below the cell text. */
const NAV_ICON_SIZE = 16;

/** ISO dates in, parsed calendar dates out. The machine works in `DateValue`;
 *  the public API is the string form everyone already stores. */
const toDateValues = (dates: string[] | undefined) =>
  dates ? dates.map((d) => parseDate(d)) : undefined;

/** @deprecated Use DateInput for a single date or DateRangeInput for a range. DatePicker is no longer documented and will be removed in the next major release. */
export function DatePicker({
  label,
  helperText,
  error,
  value,
  defaultValue,
  onValueChange,
  selectionMode,
  min,
  max,
  numOfMonths,
  locale,
  open,
  defaultOpen,
  onOpenChange,
  size = "md",
  variant,
  required,
  disabled,
  readOnly,
  name,
  formValue = "text",
  container,
  className,
}: DatePickerProps) {
  const isInvalid = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  const iconSize = CONTROL_ICON_SIZE[size as ControlSize];
  const portal = useOverlayPortal(container);
  const containedPositioning = useContainedPositioning();

  const parsedValue = useMemo(() => toDateValues(value), [value]);
  const parsedDefault = useMemo(() => toDateValues(defaultValue), [defaultValue]);
  const parsedMin = useMemo(() => (min ? parseDate(min) : undefined), [min]);
  const parsedMax = useMemo(() => (max ? parseDate(max) : undefined), [max]);
  const rootRef = useRef<HTMLDivElement>(null);
  const start = useStartingValue(value, defaultValue) ?? [];

  return (
    <ArkDatePicker.Root
      ref={rootRef}
      className={clsx(datePickerStyles({ size, variant }), className)}
      value={parsedValue}
      defaultValue={parsedDefault}
      onValueChange={(details) => onValueChange?.(details.value.map(String))}
      selectionMode={selectionMode}
      min={parsedMin}
      max={parsedMax}
      numOfMonths={numOfMonths}
      locale={locale}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(details) => onOpenChange?.(details.open)}
      invalid={isInvalid}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
      name={formValue === "data" ? undefined : name}
      positioning={{ placement: "bottom-start", gutter: 4, ...containedPositioning }}
    >
      {label && (
        <ArkDatePicker.Label className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </ArkDatePicker.Label>
      )}

      <ArkDatePicker.Control className="date-picker__control">
        <ArkDatePicker.Input className="date-picker__input" index={0} />
        {selectionMode === "range" && (
          <ArkDatePicker.Input className="date-picker__input" index={1} />
        )}
        <ArkDatePicker.Trigger className="date-picker__trigger">
          <Icon name={glyph("calendar")} size={iconSize} />
        </ArkDatePicker.Trigger>
      </ArkDatePicker.Control>

      {/* The inputs keep `required`; the ISO dates go in entries of their own. */}
      {formValue === "data" && name && (
        <ArkDatePicker.Context>
          {(api) =>
            dateFormValues(api.value.map(String), selectionMode).map((date, index) => (
              <input key={index} type="hidden" name={name} value={date} disabled={disabled} />
            ))
          }
        </ArkDatePicker.Context>
      )}

      <Portal {...portal}>
        {/* The positioner className must stay a plain string literal — the
            overlay-stacking test scans for it, and a clsx() call here silently
            unregisters the layer. */}
        <ArkDatePicker.Positioner className="date-picker__positioner">
          <ArkDatePicker.Content className="date-picker__popup">
            <ArkDatePicker.View view="day">
              <ArkDatePicker.Context>
                {(api) => (
                  <>
                    <ArkDatePicker.ViewControl className="date-picker__view-control">
                      <ArkDatePicker.PrevTrigger className="date-picker__nav">
                        <Icon name={glyph("chevron-left")} size={NAV_ICON_SIZE} />
                      </ArkDatePicker.PrevTrigger>
                      <ArkDatePicker.ViewTrigger className="date-picker__view-trigger">
                        <ArkDatePicker.RangeText />
                      </ArkDatePicker.ViewTrigger>
                      <ArkDatePicker.NextTrigger className="date-picker__nav">
                        <Icon name={glyph("chevron-right")} size={NAV_ICON_SIZE} />
                      </ArkDatePicker.NextTrigger>
                    </ArkDatePicker.ViewControl>

                    <ArkDatePicker.Table className="date-picker__table">
                      <ArkDatePicker.TableHead>
                        <ArkDatePicker.TableRow>
                          {api.weekDays.map((day) => (
                            <ArkDatePicker.TableHeader
                              key={day.long}
                              className="date-picker__weekday"
                              aria-label={day.long}
                            >
                              {day.narrow}
                            </ArkDatePicker.TableHeader>
                          ))}
                        </ArkDatePicker.TableRow>
                      </ArkDatePicker.TableHead>
                      <ArkDatePicker.TableBody>
                        {api.weeks.map((week, weekIndex) => (
                          <ArkDatePicker.TableRow key={weekIndex}>
                            {week.map((day, dayIndex) => (
                              <ArkDatePicker.TableCell
                                key={dayIndex}
                                value={day}
                                className="date-picker__cell"
                              >
                                <ArkDatePicker.TableCellTrigger className="date-picker__day">
                                  {day.day}
                                </ArkDatePicker.TableCellTrigger>
                              </ArkDatePicker.TableCell>
                            ))}
                          </ArkDatePicker.TableRow>
                        ))}
                      </ArkDatePicker.TableBody>
                    </ArkDatePicker.Table>
                  </>
                )}
              </ArkDatePicker.Context>
            </ArkDatePicker.View>
          </ArkDatePicker.Content>
        </ArkDatePicker.Positioner>
      </Portal>

      {helperText && !isInvalid && <span className="field__description">{helperText}</span>}
      {isInvalid && errorMessage && <FieldError>{errorMessage}</FieldError>}
      <MachineReset
        useApi={useDatePickerContext}
        root={rootRef}
        onReset={(api) => {
          const now = api.value.map(String);
          if (now.length === start.length && now.every((d, i) => d === start[i])) return;
          if (start.length) api.setValue(start.map((d) => parseDate(d)));
          else api.clearValue();
        }}
      />
    </ArkDatePicker.Root>
  );
}
