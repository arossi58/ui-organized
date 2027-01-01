import { useId, useMemo, useRef, type FormEvent } from "react";
import {
  DatePicker as ArkDatePicker,
  Portal,
  parseDate,
  useDatePickerContext,
  useLocaleContext,
  type DateValue,
} from "@ark-ui/react";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { FieldError } from "../FieldError/index.js";
import {
  CONTROL_ICON_SIZE,
  dateFormValues,
  datePickerStyles,
  formatTypedDate,
  pastedDateText,
  readTypedDate,
  tagStyles,
  toISODate,
  typedDatePlaceholder,
  type ControlSize,
} from "@ui-organized/core";
import type { DatePickerProps } from "./DatePicker.types.js";
import "@ui-organized/core/components/DatePicker/DatePicker.css";
import { useContainedPositioning, useOverlayPortal } from "../../preview/useOverlayPortal.js";
import { glyph } from "../../icons/glyph.js";
import { MachineReset, useStartingValue } from "../../utils/useFormReset.js";
import { reportableInput } from "../../utils/reportableInput.js";
import { useTagOverflow } from "../../utils/useTagOverflow.js";

/** Weekday header and navigation glyphs stay one step below the cell text. */
const NAV_ICON_SIZE = 16;

/** ISO dates in, parsed calendar dates out. The machine works in `DateValue`;
 *  the public API is the string form everyone already stores. */
const toDateValues = (dates: string[] | undefined) =>
  dates ? dates.map((d) => parseDate(d)) : undefined;

/** The field's text: Gregorian in the locale's own order and digits, as in Angular. */
const formatField = (date: DateValue, { locale }: { locale: string }) =>
  formatTypedDate({ year: date.year, month: date.month - 1, day: date.day }, locale);

/** Reads typed text back. zag's own parse knows Latin digits only. */
const parseField = (text: string, { locale }: { locale: string }) => {
  const day = readTypedDate(text, locale);
  return day ? parseDate(toISODate(day)) : undefined;
};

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
  const multiple = selectionMode === "multiple";
  // Passed to the machine so the parts' ids, zag's own pattern, can be named
  // here: multiple mode's field is labelled by the label and its dates.
  const machineId = useId();
  const triggerId = `datepicker:${machineId}:trigger`;
  // The machine's own locale: this prop, else the nearest LocaleProvider's.
  const contextLocale = useLocaleContext().locale;
  const fieldLocale = locale ?? contextLocale;

  /**
   * zag lets only the locale's digits and separator into the field, so a
   * pasted "2026-04-03" would reach it as "20260403". Text given all at once
   * that reads as a date is put in the field's own form first.
   */
  const onInputCapture = (event: FormEvent<HTMLDivElement>) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const text = pastedDateText(input.value, event.nativeEvent as InputEvent, fieldLocale);
    if (text !== null) input.value = text;
  };

  return (
    <ArkDatePicker.Root
      ref={rootRef}
      id={machineId}
      className={clsx(datePickerStyles({ size, variant }), className)}
      value={parsedValue}
      defaultValue={parsedDefault}
      onValueChange={(details) => onValueChange?.(details.value.map(String))}
      selectionMode={selectionMode}
      min={parsedMin}
      max={parsedMax}
      numOfMonths={numOfMonths}
      locale={locale}
      format={formatField}
      parse={parseField}
      placeholder={typedDatePlaceholder(fieldLocale)}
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
        // In multiple mode there is no input to point at: the field is the trigger.
        <ArkDatePicker.Label className="field__label" htmlFor={multiple ? triggerId : undefined}>
          {label}
          {required && <span className="field__required" aria-hidden="true" />}
        </ArkDatePicker.Label>
      )}

      {multiple ? (
        <ArkDatePicker.Control className="date-picker__control date-picker__box">
          <MultipleField
            machineId={machineId}
            hasLabel={!!label}
            iconSize={iconSize}
            interactive={!disabled && !readOnly}
            name={formValue === "data" ? undefined : name}
            required={required}
            disabled={disabled}
          />
        </ArkDatePicker.Control>
      ) : (
        <ArkDatePicker.Control className="date-picker__control" onInputCapture={onInputCapture}>
          <ArkDatePicker.Input className="date-picker__input" index={0} />
          {selectionMode === "range" && (
            <ArkDatePicker.Input className="date-picker__input" index={1} />
          )}
          <ArkDatePicker.Trigger className="date-picker__trigger">
            <Icon name={glyph("calendar")} size={iconSize} />
          </ArkDatePicker.Trigger>
        </ArkDatePicker.Control>
      )}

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

                    {/* One table per month on show (`numOfMonths`). Each is the
                        machine's own `getOffset` from the first, with that
                        month's range for its cells, and named after its month:
                        zag names every table after the whole range. */}
                    <div className="date-picker__months">
                      {visibleMonths(api).map((month, monthIndex) => (
                        <ArkDatePicker.Table
                          key={monthIndex}
                          className="date-picker__table"
                          aria-label={month.visibleRangeText.start}
                        >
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
                            {month.weeks.map((week, weekIndex) => (
                              <ArkDatePicker.TableRow key={weekIndex}>
                                {week.map((day, dayIndex) => (
                                  <ArkDatePicker.TableCell
                                    key={dayIndex}
                                    value={day}
                                    visibleRange={month.visibleRange}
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
                      ))}
                    </div>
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

type DatePickerApi = ReturnType<typeof useDatePickerContext>;

/**
 * The months on show, first to last: what each day table draws. `getOffset`
 * of none is the visible range itself, so the first month needs no case.
 */
const visibleMonths = (api: DatePickerApi) =>
  Array.from({ length: api.numOfMonths }, (_, months) => api.getOffset({ months }));

/** The remove glyph is smaller than a content icon, as on Tag (and Select). */
const REMOVE_ICON_SIZE = 12;

/**
 * Multiple mode's field: the picked dates as tags on one line with a "+N" for
 * those that do not fit, as a multiple Select shows its choices. There is
 * nothing to type: Ark's trigger, stretched under the tags (see
 * DatePicker.css), is the field, and opens the calendar wherever it is
 * clicked. It holds the dates as visually hidden text, and is named by the
 * label and that text; the tags are aria-hidden and their remove buttons
 * pointer-only, as Select's are.
 *
 * Every tag renders so it can be measured; the overflow is marked and hidden by
 * CSS. Without layout (the server, jsdom) nothing is measured and all show.
 *
 * The form input after them sends the dates as the field shows them, joined as
 * a TagsInput joins its tags, and carries `required`: visually hidden rather
 * than `hidden`, so the browser can say why an empty one blocks a submit, and
 * passing focus on to the field.
 */
function MultipleField({
  machineId,
  hasLabel,
  iconSize,
  interactive,
  name,
  required,
  disabled,
}: {
  machineId: string;
  hasLabel: boolean;
  iconSize: number;
  interactive: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const api = useDatePickerContext();
  const shown = api.valueAsString;
  const text = shown.join(", ");
  const valueId = `datepicker:${machineId}:value`;
  // With no label, the trigger's own name ("Open calendar") leads instead.
  const namedBy = hasLabel ? `datepicker:${machineId}:label:0` : `datepicker:${machineId}:trigger`;

  const { rowRef, fits } = useTagOverflow(shown.join("\u0000"));
  const fitting = fits ?? shown.length;
  const more = shown.length - fitting;
  const tag = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });

  return (
    <>
      <ArkDatePicker.Trigger
        className="date-picker__field"
        aria-labelledby={`${namedBy} ${valueId}`}
      >
        <span className="date-picker__value" id={valueId}>
          {text}
        </span>
      </ArkDatePicker.Trigger>
      <div className="date-picker__tags" aria-hidden="true" ref={rowRef}>
        {shown.map((date, index) => (
          <span
            key={api.value[index]?.toString() ?? index}
            className={tag}
            data-tag=""
            data-overflowed={index >= fitting ? "" : undefined}
          >
            <span className="tag__label">{date}</span>
            {interactive && (
              <button
                type="button"
                className="tag__remove"
                tabIndex={-1}
                aria-label={`Remove ${date}`}
                // Cancelled so focus stays where it is rather than on a button about to go.
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => api.setValue(api.value.filter((_, at) => at !== index))}
              >
                <Icon name={glyph("close")} size={REMOVE_ICON_SIZE} />
              </button>
            )}
          </span>
        ))}
        {more > 0 && (
          <span className={clsx(tag, "date-picker__tag-more")}>
            <span className="tag__label">+{more}</span>
          </span>
        )}
      </div>
      <span className="date-picker__indicator" aria-hidden="true">
        <Icon name={glyph("calendar")} size={iconSize} />
      </span>
      <input
        {...reportableInput("date-picker", '[data-part="trigger"]')}
        name={name}
        value={text}
        onChange={() => {}}
        required={required}
        disabled={disabled}
      />
    </>
  );
}
