<!--
  Calendar-driven date field, backed by Ark's DatePicker machine.

  The public API is ISO date strings; the machine works in `DateValue` objects,
  and the conversion happens at this boundary so nothing downstream has to know
  about `@internationalized/date`.
-->
<script lang="ts">
  import {
    DatePicker as ArkDatePicker,
    Portal,
    parseDate,
    useLocaleContext,
    type DateValue,
    type useDatePickerContext,
  } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    CONTROL_ICON_SIZE,
    dateFormValues,
    datePickerStyles,
    formatTypedDate,
    pastedDateText,
    readTypedDate,
    toISODate,
    typedDatePlaceholder,
  } from "@ui-organized/core";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import DatePickerField from "./DatePickerField.svelte";
  import type { DatePickerProps } from "./DatePicker.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  // Multiple mode's dates are tags, ahead of the sheet that sizes them in the field.
  import "@ui-organized/core/components/Tag/Tag.css";
  import "@ui-organized/core/components/DatePicker/DatePicker.css";
  import { glyph } from "../../icons/glyph.js";
  import { untrack } from "svelte";
  import { keptValue } from "../../internal/kept.svelte.js";
  import { formReset, sameValue } from "../../internal/formReset.svelte.js";

  /** Weekday header and navigation glyphs stay one step below the cell text. */
  const NAV_ICON_SIZE = 16;

  let {
    label,
    helperText,
    error,
    value = $bindable(),
    defaultValue,
    onValueChange,
    selectionMode,
    min,
    max,
    numOfMonths,
    locale,
    open = $bindable(),
    defaultOpen,
    onOpenChange,
    size = "md",
    variant,
    required,
    disabled,
    readOnly,
    name,
    formValue = "text",
    portalContainer,
    class: className,
  }: DatePickerProps = $props();

  // Kept as well as written, so a change to a spread caller's props can't undo it.
  const kept = keptValue(() => value, (next) => (value = next));

  // A form reset brings back the starting dates, the value at mount if
  // controlled, and reports them as an edit would (see formReset).
  let resetRoot = $state<HTMLElement | null>(null);
  const start = untrack(() => value ?? defaultValue);
  formReset(
    () => resetRoot,
    () => {
      const next = start ?? [];
      if (kept.current === undefined || sameValue(kept.current, next)) return;
      kept.current = next;
      onValueChange?.(next);
    },
  );

  const multiple = $derived(selectionMode === "multiple");
  // Passed to the machine so the parts' ids, zag's own pattern, can be named
  // here: multiple mode's field is labelled by the label and its dates.
  const machineId = $props.id();
  const triggerId = `datepicker:${machineId}:trigger`;
  // The machine's own locale: this prop, else the nearest LocaleProvider's.
  const contextLocale = useLocaleContext();
  const fieldLocale = $derived(locale ?? contextLocale().locale);

  /** The field's text: Gregorian in the locale's own order and digits, as in Angular. */
  const formatField = (date: DateValue, details: { locale: string }) =>
    formatTypedDate({ year: date.year, month: date.month - 1, day: date.day }, details.locale);

  /** Reads typed text back. zag's own parse knows Latin digits only. */
  const parseField = (text: string, details: { locale: string }) => {
    const day = readTypedDate(text, details.locale);
    return day ? parseDate(toISODate(day)) : undefined;
  };

  /**
   * zag lets only the locale's digits and separator into the field, so a
   * pasted "2026-04-03" would reach it as "20260403". Text given all at once
   * that reads as a date is put in the field's own form first.
   */
  const onInputCapture = (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const text = pastedDateText(input.value, event as InputEvent, fieldLocale);
    if (text !== null) input.value = text;
  };

  type DatePickerApi = ReturnType<ReturnType<typeof useDatePickerContext>>;
  /**
   * The months on show, first to last: what each day table draws. `getOffset`
   * of none is the visible range itself, so the first month needs no case.
   */
  const visibleMonths = (api: DatePickerApi) =>
    Array.from({ length: api.numOfMonths }, (_, months) => api.getOffset({ months }));

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
  const iconSize = $derived(CONTROL_ICON_SIZE[size]);

  /** ISO dates in, parsed calendar dates out. */
  const parsedValue = $derived(kept.current ? kept.current.map((d) => parseDate(d)) : undefined);
  const parsedDefault = $derived(defaultValue ? defaultValue.map((d) => parseDate(d)) : undefined);
  const parsedMin = $derived(min ? parseDate(min) : undefined);
  const parsedMax = $derived(max ? parseDate(max) : undefined);
</script>

<ArkDatePicker.Root
  bind:ref={resetRoot}
  id={machineId}
  class={clsx(datePickerStyles({ size, variant }), className)}
  value={parsedValue}
  defaultValue={parsedDefault}
  onValueChange={(details) => {
    const next = details.value.map(String);
    kept.current = next;
    onValueChange?.(next);
  }}
  {selectionMode}
  min={parsedMin}
  max={parsedMax}
  {numOfMonths}
  {locale}
  format={formatField}
  parse={parseField}
  placeholder={typedDatePlaceholder(fieldLocale)}
  bind:open
  {defaultOpen}
  onOpenChange={(details) => onOpenChange?.(details.open)}
  invalid={isInvalid}
  {required}
  {disabled}
  {readOnly}
  name={formValue === "data" ? undefined : name}
  positioning={{ placement: "bottom-start", gutter: 4 }}
>
  {#if label}
    <!-- In multiple mode there is no input to point at: the field is the trigger. -->
    <ArkDatePicker.Label class="field__label" {...multiple ? { for: triggerId } : {}}>
      {label}
      {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
    </ArkDatePicker.Label>
  {/if}

  {#if multiple}
    <ArkDatePicker.Control class="date-picker__control date-picker__box">
      <DatePickerField
        {machineId}
        hasLabel={!!label}
        {iconSize}
        interactive={!disabled && !readOnly}
        name={formValue === "data" ? undefined : name}
        {required}
        {disabled}
      />
    </ArkDatePicker.Control>
  {:else}
    <ArkDatePicker.Control class="date-picker__control" oninputcapture={onInputCapture}>
      <ArkDatePicker.Input class="date-picker__input" index={0} />
      {#if selectionMode === "range"}
        <ArkDatePicker.Input class="date-picker__input" index={1} />
      {/if}
      <ArkDatePicker.Trigger class="date-picker__trigger">
        <Icon name={glyph("calendar")} size={iconSize} />
      </ArkDatePicker.Trigger>
    </ArkDatePicker.Control>
  {/if}

  <!-- The inputs keep `required`; the ISO dates go in entries of their own. -->
  {#if formValue === "data" && name}
    <ArkDatePicker.Context>
      {#snippet render(api)}
        {#each dateFormValues(api().value.map(String), selectionMode) as date, index (index)}
          <input type="hidden" {name} value={date} {disabled} />
        {/each}
      {/snippet}
    </ArkDatePicker.Context>
  {/if}

  <Portal container={portalContainer ?? undefined}>
    <!--
      The positioner class must stay a plain string literal — the
      overlay-stacking test scans for it, and a clsx() call here silently
      unregisters the layer.
    -->
    <ArkDatePicker.Positioner class="date-picker__positioner">
      <ArkDatePicker.Content class="date-picker__popup">
        <ArkDatePicker.View view="day">
          <ArkDatePicker.Context>
            {#snippet render(api)}
              <ArkDatePicker.ViewControl class="date-picker__view-control">
                <ArkDatePicker.PrevTrigger class="date-picker__nav">
                  <Icon name={glyph("chevron-left")} size={NAV_ICON_SIZE} />
                </ArkDatePicker.PrevTrigger>
                <ArkDatePicker.ViewTrigger class="date-picker__view-trigger">
                  <ArkDatePicker.RangeText />
                </ArkDatePicker.ViewTrigger>
                <ArkDatePicker.NextTrigger class="date-picker__nav">
                  <Icon name={glyph("chevron-right")} size={NAV_ICON_SIZE} />
                </ArkDatePicker.NextTrigger>
              </ArkDatePicker.ViewControl>

              <!--
                One table per month on show (numOfMonths). Each is the
                machine's own getOffset from the first, with that month's range
                for its cells, and named after its month: zag names every table
                after the whole range.
              -->
              <div class="date-picker__months">
                {#each visibleMonths(api()) as month, monthIndex (monthIndex)}
                  <ArkDatePicker.Table class="date-picker__table" aria-label={month.visibleRangeText.start}>
                    <ArkDatePicker.TableHead>
                      <ArkDatePicker.TableRow>
                        {#each api().weekDays as day (day.long)}
                          <ArkDatePicker.TableHeader
                            class="date-picker__weekday"
                            aria-label={day.long}
                          >
                            {day.narrow}
                          </ArkDatePicker.TableHeader>
                        {/each}
                      </ArkDatePicker.TableRow>
                    </ArkDatePicker.TableHead>
                    <ArkDatePicker.TableBody>
                      {#each month.weeks as week, weekIndex (weekIndex)}
                        <ArkDatePicker.TableRow>
                          {#each week as day, dayIndex (dayIndex)}
                            <!--
                              The cell props are spread here rather than left to
                              `TableCell`, which drops them in @ark-ui/svelte 5.24.0.
                              Its `date-picker-table-cell.svelte` builds them with
                              `$derived(() => …)` where every sibling wrapper uses
                              `$derived.by(() => …)`, so what reaches `mergeProps` is
                              the thunk rather than the object — and a function has
                              no own enumerable keys, so the merge contributes
                              nothing. The `<td>` came out with a class and literally
                              nothing else: no `role="gridcell"`, no `aria-selected`,
                              no `data-value`, so the grid was not a grid to a screen
                              reader. Ark React and Ark Vue both call the same
                              `getDayTableCellProps`, so this restores what they emit
                              rather than inventing anything; when Ark Svelte fixes
                              it, `mergeProps` will merge two identical objects and
                              this spread can go.
                            -->
                            <ArkDatePicker.TableCell
                              value={day}
                              visibleRange={month.visibleRange}
                              class="date-picker__cell"
                              {...api().getDayTableCellProps({ value: day, visibleRange: month.visibleRange })}
                            >
                              <!--
                                And a `<div>`, because @ark-ui/svelte's
                                `TableCellTrigger` renders `<Ark as="button">` where
                                Ark React and Ark Vue render `ark.div`. zag puts
                                `role="button"` on it either way, so the semantics
                                are the wrapper's choice — but the shared
                                `.date-picker__day` rule sets no border, background,
                                padding or appearance, having been written for a
                                div. On a real `<button>` the UA styles win: every
                                day cell rendered with a 2px outset border on
                                #efefef. Same markup as the other two libraries is
                                also the only way one stylesheet can style all three.
                              -->
                              <ArkDatePicker.TableCellTrigger>
                                {#snippet asChild(props)}
                                  <div {...props({ class: "date-picker__day" })}>{day.day}</div>
                                {/snippet}
                              </ArkDatePicker.TableCellTrigger>
                            </ArkDatePicker.TableCell>
                          {/each}
                        </ArkDatePicker.TableRow>
                      {/each}
                    </ArkDatePicker.TableBody>
                  </ArkDatePicker.Table>
                {/each}
              </div>
            {/snippet}
          </ArkDatePicker.Context>
        </ArkDatePicker.View>
      </ArkDatePicker.Content>
    </ArkDatePicker.Positioner>
  </Portal>

  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
</ArkDatePicker.Root>
