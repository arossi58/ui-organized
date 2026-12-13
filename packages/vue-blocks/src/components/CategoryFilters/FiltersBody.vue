<!--
  What CategoryFilters draws in its panel and, while it is open, in its Sheet:
  the chosen filters as removable chips, over the groups in an Accordion. Each
  copy keeps its own open groups.
-->
<script setup lang="ts">
import { computed, h, markRaw, type FunctionalComponent } from "vue";
import { Accordion, Tag } from "@ui-organized/vue";
import {
  activeFilterKey,
  removeFilterLabel,
  type BlockActiveFilterData,
} from "@ui-organized/blocks-core";
import FilterControl from "./FilterControl.vue";
import type { CategoryFiltersGroup, CategoryFiltersValue } from "../../types.js";

const props = defineProps<{
  groups: CategoryFiltersGroup[];
  value: CategoryFiltersValue;
  /** The chosen filters, as chips. */
  active: BlockActiveFilterData[];
  showActive: boolean;
  removeLabel: string;
  /** The heading level of each group's title. */
  groupLevel: 2 | 3 | 4 | 5 | 6;
  rangeMinLabel: string;
  rangeMaxLabel: string;
}>();
const emit = defineEmits<{
  change: [value: CategoryFiltersValue];
  remove: [event: MouseEvent, chip: BlockActiveFilterData, at: number];
}>();

// An accordion takes each item's content as a component. Each reads the value
// when it renders, so a change redraws the control and never remounts it.
const items = computed(() =>
  props.groups.map((group) => {
    const Control: FunctionalComponent = () =>
      h(FilterControl, {
        group,
        value: props.value,
        rangeMinLabel: props.rangeMinLabel,
        rangeMaxLabel: props.rangeMaxLabel,
        onChange: (next: CategoryFiltersValue) => emit("change", next),
      });
    return { value: group.id, title: group.label, content: markRaw(Control) };
  }),
);
const opened = computed(() => props.groups.map((group) => group.id));
</script>

<template>
  <div class="block-category-filters__body">
    <ul v-if="showActive && active.length > 0" class="block-category-filters__active">
      <li
        v-for="(chip, at) in active"
        :key="activeFilterKey(chip)"
        class="block-category-filters__chip"
      >
        <Tag
          variant="neutral"
          appearance="subtle"
          removable
          :remove-label="removeFilterLabel(removeLabel, chip.label)"
          @remove="(event: MouseEvent) => emit('remove', event, chip, at)"
          >{{ chip.label }}</Tag
        >
      </li>
    </ul>
    <Accordion
      class="block-category-filters__groups"
      size="sm"
      :heading-level="groupLevel"
      :default-value="opened"
      :items="items"
    />
  </div>
</template>
