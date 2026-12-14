<!--
  One group's control: a list of Checkboxes, a RadioGroup, or two Ranges that
  stop at each other (the library's Range has one thumb). It reports the whole
  value a change leaves.
-->
<script setup lang="ts">
import { computed } from "vue";
import { Checkbox, RadioGroup, Range } from "@ui-organized/vue";
import {
  filterGroupValues,
  filterOptionLabel,
  filterRange,
  filterValueLabel,
  setFilterRangeEnd,
  toggleFilterValue,
} from "@ui-organized/blocks-core";
import type { CategoryFiltersGroup, CategoryFiltersValue } from "../../types.js";

const props = defineProps<{
  group: CategoryFiltersGroup;
  value: CategoryFiltersValue;
  rangeMinLabel: string;
  rangeMaxLabel: string;
}>();
const emit = defineEmits<{ change: [value: CategoryFiltersValue] }>();

const chosen = computed(() => filterGroupValues(props.group, props.value));
const range = computed(() =>
  props.group.type === "range" ? filterRange(props.group, props.value) : ([0, 0] as const),
);
const format = (amount: number) =>
  filterValueLabel(props.group.type === "range" ? props.group.valueLabel : undefined, amount);
const radios = computed(() =>
  props.group.type === "radio"
    ? props.group.options.map((option) => ({
        value: option.value,
        label: filterOptionLabel(option),
        disabled: option.disabled,
      }))
    : [],
);

function setEnd(end: "low" | "high", amount: number) {
  if (props.group.type === "range") {
    emit("change", setFilterRangeEnd(props.value, props.group, end, amount));
  }
}
</script>

<template>
  <div v-if="group.type === 'range'" class="block-category-filters__range">
    <Range
      :aria-label="rangeMinLabel"
      size="sm"
      :min="group.min"
      :max="group.max"
      :step="group.step"
      :model-value="range[0]"
      :format-value="format"
      @value-change="(next: number) => setEnd('low', next)"
    />
    <Range
      :aria-label="rangeMaxLabel"
      size="sm"
      :min="group.min"
      :max="group.max"
      :step="group.step"
      :model-value="range[1]"
      :format-value="format"
      @value-change="(next: number) => setEnd('high', next)"
    />
  </div>
  <!-- An empty value is no option's, so nothing is chosen. -->
  <RadioGroup
    v-else-if="group.type === 'radio'"
    class="block-category-filters__options"
    :aria-label="group.label"
    :options="radios"
    :model-value="chosen[0] ?? ''"
    @value-change="(next: string) => emit('change', toggleFilterValue(value, group, next, true))"
  />
  <ul v-else class="block-category-filters__options">
    <li v-for="option in group.options" :key="option.value" class="block-category-filters__option">
      <Checkbox
        :label="filterOptionLabel(option)"
        :checked="chosen.includes(option.value)"
        :disabled="option.disabled"
        @checked-change="
          (on: boolean) => emit('change', toggleFilterValue(value, group, option.value, on))
        "
      />
    </li>
  </ul>
</template>
