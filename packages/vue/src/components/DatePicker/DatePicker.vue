<!--
  Calendar-driven date field, backed by Ark's DatePicker machine.

  The public API is ISO date strings; the machine works in `DateValue` objects,
  and the conversion happens at this boundary so nothing downstream has to know
  about `@internationalized/date`.
-->
<script setup lang="ts">
import ClientTeleport from "../../ClientTeleport.vue";
import { computed, useAttrs, useId } from "vue";
import {
  DatePicker as ArkDatePicker,
  DEFAULT_LOCALE,
  parseDate,
  useDatePickerContext,
  useLocaleContext,
  type DateValue,
} from "@ark-ui/vue";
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
import { definedOnly } from "../../props.js";
import { MachineReset, machineReset } from "../../formReset.js";
import Icon from "../Icon/Icon.vue";
import FieldError from "../FieldError/FieldError.vue";
import DatePickerField from "./DatePickerField.vue";
import type { DatePickerProps } from "./DatePicker.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
// Multiple mode's dates are tags, ahead of the sheet that sizes them in the field.
import "@ui-organized/core/components/Tag/Tag.css";
import "@ui-organized/core/components/DatePicker/DatePicker.css";
import { glyph } from "../../icons/glyph.js";

/** Weekday header and navigation glyphs stay one step below the cell text. */
const NAV_ICON_SIZE = 16;

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts an
// absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — see ../../props.ts. `open: false` in particular means
// "controlled and closed" and would pin the calendar shut forever.
const props = withDefaults(defineProps<DatePickerProps>(), {
  size: "md",
  formValue: "text",
  open: undefined,
  defaultOpen: undefined,
  required: undefined,
  disabled: undefined,
  readOnly: undefined,
});
const emit = defineEmits<{
  "update:modelValue": [value: string[]];
  valueChange: [value: string[]];
  "update:open": [open: boolean];
  openChange: [open: boolean];
}>();

const attrs = useAttrs();
const isInvalid = computed(() => !!props.error);
const errorMessage = computed(() => (typeof props.error === "string" ? props.error : undefined));
const iconSize = computed(() => CONTROL_ICON_SIZE[props.size]);
const multiple = computed(() => props.selectionMode === "multiple");
// Passed to the machine so the parts' ids, zag's own pattern, can be named
// here: multiple mode's field is labelled by the label and its dates.
const machineId = useId();
const triggerId = `datepicker:${machineId}:trigger`;
// The machine's own locale: this prop, else the nearest LocaleProvider's.
const contextLocale = useLocaleContext(DEFAULT_LOCALE);
const fieldLocale = computed(() => props.locale ?? contextLocale.value.locale);

/** The field's text: Gregorian in the locale's own order and digits, as in Angular. */
const formatField = (date: DateValue, { locale }: { locale: string }) =>
  formatTypedDate({ year: date.year, month: date.month - 1, day: date.day }, locale);

/** Reads typed text back. zag's own parse knows Latin digits only. */
const parseField = (text: string, { locale }: { locale: string }) => {
  const day = readTypedDate(text, locale);
  return day ? parseDate(toISODate(day)) : undefined;
};

/**
 * zag lets only the locale's digits and separator into the field, so a pasted
 * "2026-04-03" would reach it as "20260403". Text given all at once that reads
 * as a date is put in the field's own form first.
 */
const onInputCapture = (event: Event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const text = pastedDateText(input.value, event as InputEvent, fieldLocale.value);
  if (text !== null) input.value = text;
};

/**
 * The months on show, first to last: what each day table draws. `getOffset`
 * of none is the visible range itself, so the first month needs no case.
 */
const visibleMonths = (api: ReturnType<typeof useDatePickerContext>["value"]) =>
  Array.from({ length: api.numOfMonths }, (_, months) => api.getOffset({ months }));

const rootClass = computed(() =>
  clsx(datePickerStyles({ size: props.size, variant: props.variant }), attrs.class as string),
);

// ISO dates in, parsed calendar dates out. Ark Vue names the controlled value
// `modelValue`; see Select for the same rename.
const rootProps = computed(() =>
  definedOnly({
    modelValue: props.modelValue ? props.modelValue.map((d) => parseDate(d)) : undefined,
    defaultValue: props.defaultValue ? props.defaultValue.map((d) => parseDate(d)) : undefined,
    selectionMode: props.selectionMode,
    min: props.min ? parseDate(props.min) : undefined,
    max: props.max ? parseDate(props.max) : undefined,
    id: machineId,
    numOfMonths: props.numOfMonths,
    locale: props.locale,
    format: formatField,
    parse: parseField,
    placeholder: typedDatePlaceholder(fieldLocale.value),
    open: props.open,
    defaultOpen: props.defaultOpen,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    name: props.formValue === "data" ? undefined : props.name,
  }),
);
// A form reset brings back the starting dates, the value at mount if
// controlled, and reports them as a pick would.
const start = props.modelValue ?? props.defaultValue ?? [];
const reset = machineReset(useDatePickerContext, (api) => {
  const now = api.value.map(String);
  if (now.length === start.length && now.every((d, i) => d === start[i])) return;
  if (start.length > 0) api.setValue(start.map((d) => parseDate(d)));
  else api.clearValue();
});
</script>

<template>
  <ArkDatePicker.Root
    :class="rootClass"
    v-bind="rootProps"
    :invalid="isInvalid"
    :positioning="{ placement: 'bottom-start', gutter: 4 }"
    @value-change="
      (details) => {
        const next = details.value.map(String);
        emit('update:modelValue', next);
        emit('valueChange', next);
      }
    "
    @open-change="
      (details) => {
        emit('update:open', details.open);
        emit('openChange', details.open);
      }
    "
  >
    <MachineReset v-bind="reset" />
    <!--
      In multiple mode there is no input to point at: the field is the trigger.
      Bound as an object, because a fallthrough `for` of undefined would replace
      the machine's in the other modes rather than leave it.
    -->
    <ArkDatePicker.Label v-if="label" class="field__label" v-bind="multiple ? { for: triggerId } : {}">
      {{ label }}
      <span v-if="required" class="field__required" aria-hidden="true" />
    </ArkDatePicker.Label>

    <ArkDatePicker.Control v-if="multiple" class="date-picker__control date-picker__box">
      <DatePickerField
        :machine-id="machineId"
        :has-label="!!label"
        :icon-size="iconSize"
        :interactive="!disabled && !readOnly"
        :name="formValue === 'data' ? undefined : name"
        :required="required"
        :disabled="disabled"
      />
    </ArkDatePicker.Control>
    <ArkDatePicker.Control v-else class="date-picker__control" @input.capture="onInputCapture">
      <ArkDatePicker.Input class="date-picker__input" :index="0" />
      <ArkDatePicker.Input
        v-if="selectionMode === 'range'"
        class="date-picker__input"
        :index="1"
      />
      <ArkDatePicker.Trigger class="date-picker__trigger">
        <Icon :name="glyph('calendar')" :size="iconSize" />
      </ArkDatePicker.Trigger>
    </ArkDatePicker.Control>

    <!-- The inputs keep `required`; the ISO dates go in entries of their own. -->
    <ArkDatePicker.Context v-if="formValue === 'data' && name" v-slot="api">
      <input
        v-for="(date, index) in dateFormValues(api.value.map(String), selectionMode)"
        :key="index"
        type="hidden"
        :name="name"
        :value="date"
        :disabled="disabled"
      />
    </ArkDatePicker.Context>

    <!--
      Vue has no Ark Portal component — Teleport is built into the framework, and
      Ark Vue relies on it rather than shipping its own.
    -->
    <ClientTeleport :to="portalContainer ?? 'body'">
      <!--
        The positioner class must stay a plain string literal — the
        overlay-stacking test scans for it, and a clsx() call here silently
        unregisters the layer.
      -->
      <ArkDatePicker.Positioner class="date-picker__positioner">
        <ArkDatePicker.Content class="date-picker__popup">
          <ArkDatePicker.View view="day">
            <ArkDatePicker.Context v-slot="api">
              <ArkDatePicker.ViewControl class="date-picker__view-control">
                <ArkDatePicker.PrevTrigger class="date-picker__nav">
                  <Icon :name="glyph('chevron-left')" :size="NAV_ICON_SIZE" />
                </ArkDatePicker.PrevTrigger>
                <ArkDatePicker.ViewTrigger class="date-picker__view-trigger">
                  <ArkDatePicker.RangeText />
                </ArkDatePicker.ViewTrigger>
                <ArkDatePicker.NextTrigger class="date-picker__nav">
                  <Icon :name="glyph('chevron-right')" :size="NAV_ICON_SIZE" />
                </ArkDatePicker.NextTrigger>
              </ArkDatePicker.ViewControl>

              <!--
                One table per month on show (numOfMonths). Each is the machine's
                own getOffset from the first, with that month's range for its
                cells, and named after its month: zag names every table after
                the whole range.
              -->
              <div class="date-picker__months">
                <ArkDatePicker.Table
                  v-for="(month, monthIndex) in visibleMonths(api)"
                  :key="monthIndex"
                  class="date-picker__table"
                  :aria-label="month.visibleRangeText.start"
                >
                  <ArkDatePicker.TableHead>
                    <ArkDatePicker.TableRow>
                      <ArkDatePicker.TableHeader
                        v-for="day in api.weekDays"
                        :key="day.long"
                        class="date-picker__weekday"
                        :aria-label="day.long"
                      >
                        {{ day.narrow }}
                      </ArkDatePicker.TableHeader>
                    </ArkDatePicker.TableRow>
                  </ArkDatePicker.TableHead>
                  <ArkDatePicker.TableBody>
                    <ArkDatePicker.TableRow
                      v-for="(week, weekIndex) in month.weeks"
                      :key="weekIndex"
                    >
                      <ArkDatePicker.TableCell
                        v-for="(day, dayIndex) in week"
                        :key="dayIndex"
                        :value="day"
                        :visible-range="month.visibleRange"
                        class="date-picker__cell"
                      >
                        <ArkDatePicker.TableCellTrigger class="date-picker__day">
                          {{ day.day }}
                        </ArkDatePicker.TableCellTrigger>
                      </ArkDatePicker.TableCell>
                    </ArkDatePicker.TableRow>
                  </ArkDatePicker.TableBody>
                </ArkDatePicker.Table>
              </div>
            </ArkDatePicker.Context>
          </ArkDatePicker.View>
        </ArkDatePicker.Content>
      </ArkDatePicker.Positioner>
    </ClientTeleport>

    <span v-if="helperText && !isInvalid" class="field__description">{{ helperText }}</span>
    <FieldError v-if="isInvalid && errorMessage" :message="errorMessage" />
  </ArkDatePicker.Root>
</template>
