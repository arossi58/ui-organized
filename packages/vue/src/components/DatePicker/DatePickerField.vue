<!--
  Multiple mode's field: the picked dates as tags on one line with a "+N" for
  those that do not fit, as a multiple Select shows its choices. There is
  nothing to type: Ark's trigger, stretched under the tags (see DatePicker.css),
  is the field, and opens the calendar wherever it is clicked. It holds the
  dates as visually hidden text, and is named by the label and that text; the
  tags are aria-hidden and their remove buttons pointer-only, as Select's are.

  Every tag renders so it can be measured; the overflow is marked and hidden by
  CSS. Without layout (the server, jsdom) nothing is measured and all show.

  The form input after them sends the dates as the field shows them, joined as
  a TagsInput joins its tags, and carries `required`: visually hidden rather
  than `hidden`, so the browser can say why an empty one blocks a submit, and
  passing focus on to the field. React's MultipleField does the same.
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { DatePicker as ArkDatePicker, useDatePickerContext } from "@ark-ui/vue";
import { clsx } from "clsx";
import { measureTagRow, tagStyles } from "@ui-organized/core";
import Icon from "../Icon/Icon.vue";
import { glyph } from "../../icons/glyph.js";
import { reportableInput } from "../../reportableInput.js";

const props = defineProps<{
  machineId: string;
  hasLabel: boolean;
  iconSize: number;
  interactive: boolean;
  name?: string;
  required?: boolean;
  disabled?: boolean;
}>();

const api = useDatePickerContext();
const row = ref<HTMLDivElement | null>(null);
const fits = ref<number | null>(null);

const shown = computed(() => api.value.valueAsString);
const text = computed(() => shown.value.join(", "));
const valueId = computed(() => `datepicker:${props.machineId}:value`);
// With no label, the trigger's own name ("Open calendar") leads instead.
const namedBy = computed(() =>
  props.hasLabel
    ? `datepicker:${props.machineId}:label:0`
    : `datepicker:${props.machineId}:trigger`,
);

let observer: ResizeObserver | null = null;
function measure() {
  const el = row.value;
  if (!el) return;
  fits.value = measureTagRow(el, Number.parseFloat(getComputedStyle(el).columnGap) || 0);
}
watch(
  [row, () => shown.value.join("\u0000")],
  () => {
    observer?.disconnect();
    const el = row.value;
    if (!el) return;
    measure();
    if (typeof ResizeObserver === "undefined") return;
    observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const tag of el.querySelectorAll(":scope > [data-tag]")) observer.observe(tag);
  },
  { flush: "post", immediate: true },
);
onBeforeUnmount(() => observer?.disconnect());

const fitting = computed(() => fits.value ?? shown.value.length);
const more = computed(() => shown.value.length - fitting.value);
const tag = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });
/** The remove glyph is smaller than a content icon, as on Tag (and Select). */
const REMOVE_ICON_SIZE = 12;

/** The form input, passing focus on to the field. */
const reportable = reportableInput("date-picker", '[data-part="trigger"]');

function remove(index: number) {
  api.value.setValue(api.value.value.filter((_, at) => at !== index));
}
</script>

<template>
  <ArkDatePicker.Trigger class="date-picker__field" :aria-labelledby="`${namedBy} ${valueId}`">
    <span :id="valueId" class="date-picker__value">{{ text }}</span>
  </ArkDatePicker.Trigger>
  <div ref="row" class="date-picker__tags" aria-hidden="true">
    <span
      v-for="(date, index) in shown"
      :key="api.value[index]?.toString() ?? index"
      :class="tag"
      data-tag=""
      :data-overflowed="index >= fitting ? '' : undefined"
    >
      <span class="tag__label">{{ date }}</span>
      <button
        v-if="interactive"
        type="button"
        class="tag__remove"
        tabindex="-1"
        :aria-label="`Remove ${date}`"
        @pointerdown.prevent
        @click="remove(index)"
      >
        <Icon :name="glyph('close')" :size="REMOVE_ICON_SIZE" />
      </button>
    </span>
    <span v-if="more > 0" :class="clsx(tag, 'date-picker__tag-more')"
      ><span class="tag__label">+{{ more }}</span></span
    >
  </div>
  <span class="date-picker__indicator" aria-hidden="true">
    <Icon :name="glyph('calendar')" :size="iconSize" />
  </span>
  <input v-bind="reportable" :name="name" :value="text" :required="required" :disabled="disabled" />
</template>
