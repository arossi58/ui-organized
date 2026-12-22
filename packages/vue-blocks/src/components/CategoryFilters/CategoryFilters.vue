<!--
  The filters beside a list of products: groups of checkboxes, radios and
  ranges that open and close, with what is chosen shown as removable chips.
  Slot: the default, what the filters narrow.

  `responsive` keeps the panel in place where the block is wide enough and
  puts it in a Sheet behind a button where it isn't. Both are rendered, and
  the block's own width shows one; the Sheet's content exists only while it is
  open. The block filters nothing itself: it reports the value, and the caller
  narrows the list and passes back how many are left. React's CategoryFilters
  renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch, type FunctionalComponent } from "vue";
import {
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
  Tag,
} from "@ui-organized/vue";
import {
  activeFilterCountLabel,
  activeFilterFocusIndex,
  activeFilters,
  blockCategoryFiltersStyles,
  clearFilters,
  removeActiveFilter,
  type BlockActiveFilterData,
} from "@ui-organized/blocks-core";
import { hostAttrs } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import FiltersBody from "./FiltersBody.vue";
import type { CategoryFiltersProps, CategoryFiltersValue } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

/** The panel in place, and the Sheet: each holds the filters, and focus stays in the one it was in. */
const SCOPE = ".block-category-filters__panel, .block-category-filters__sheet";
const TITLE = ".block-category-filters__title";
const CHIP_REMOVE = ".block-category-filters__chip .tag__remove";

defineOptions({ inheritAttrs: false });
useBlockSlots(["default"]);
const props = withDefaults(defineProps<CategoryFiltersProps>(), {
  variant: "responsive",
  headingLevel: 2,
  showActive: true,
  removeLabel: "Remove filter: {label}",
  activeCountLabel: "Active filters: {count}",
  rangeMinLabel: "Minimum",
  rangeMaxLabel: "Maximum",
  as: "div",
});
const emit = defineEmits<{
  "update:value": [value: CategoryFiltersValue];
  filtersChange: [value: CategoryFiltersValue];
}>();
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const groupLevel = computed(() => Math.min(props.headingLevel + 1, 6) as 2 | 3 | 4 | 5 | 6);
const responsive = computed(() => props.variant === "responsive");

const own = ref<CategoryFiltersValue>(props.defaultValue ?? {});
const current = computed(() => props.value ?? own.value);
const active = computed(() => activeFilters(props.groups, current.value));
const count = computed(() => active.value.length);

function change(next: CategoryFiltersValue) {
  if (next === current.value) return;
  if (props.value === undefined) own.value = next;
  emit("update:value", next);
  emit("filtersChange", next);
}

const open = ref(false);

// A removed chip and a pressed "clear" both take the focused button away with
// them. Once the value has changed and the page shows it, focus moves to the
// chip that took its place, or to the title. `index` is a chip's position, or
// -1 for the title.
let move: { scope: Element; index: number } | null = null;
watch(
  current,
  () => {
    const pending = move;
    if (!pending) return;
    move = null;
    const chips = pending.scope.querySelectorAll<HTMLElement>(CHIP_REMOVE);
    const target =
      (pending.index >= 0 ? chips[pending.index] : undefined) ??
      pending.scope.querySelector<HTMLElement>(TITLE);
    target?.focus();
  },
  { flush: "post" },
);

function remove(event: MouseEvent, chip: BlockActiveFilterData, at: number) {
  const scope = (event.currentTarget as Element | null)?.closest(SCOPE);
  if (scope) move = { scope, index: activeFilterFocusIndex(count.value - 1, at) };
  change(removeActiveFilter(current.value, props.groups, chip));
}

function clear(event: MouseEvent) {
  const scope = (event.currentTarget as Element | null)?.closest(SCOPE);
  if (scope) move = { scope, index: -1 };
  change(clearFilters());
}

// Said after a change, never on the first render: the region starts empty, so
// a server render and the first client render agree.
const announcement = ref("");
watch(
  () => props.resultsLabel,
  (label) => {
    announcement.value = label ?? "";
  },
);

const hasClear = computed(() => props.clearLabel != null && count.value > 0);

/** What a body is given, in the panel and in the Sheet alike. */
const body = computed(() => ({
  groups: props.groups,
  value: current.value,
  active: active.value,
  showActive: props.showActive,
  removeLabel: props.removeLabel,
  groupLevel: groupLevel.value,
  rangeMinLabel: props.rangeMinLabel,
  rangeMaxLabel: props.rangeMaxLabel,
  onChange: change,
  onRemove: remove,
}));

/** An `inline` block has no Sheet: its layout stands alone. */
const Bare: FunctionalComponent = (_, context) => context.slots.default?.();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCategoryFiltersStyles({ variant: props.variant, content: !!slots.default }),
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <component
      :is="responsive ? Sheet : Bare"
      v-bind="responsive ? { open, onOpenChange: (next: boolean) => (open = next) } : {}"
    >
      <div class="block-category-filters__layout">
        <div v-if="responsive" class="block-category-filters__bar">
          <SheetTrigger class="btn btn--secondary btn--md block-category-filters__trigger"
            >{{ triggerLabel
            }}<Tag
              v-if="count > 0"
              class="block-category-filters__count"
              variant="brand"
              size="sm"
              shape="pill"
              ><span aria-hidden="true">{{ count }}</span
              ><span class="block-category-filters__sr">{{
                activeFilterCountLabel(activeCountLabel, count)
              }}</span></Tag
            ></SheetTrigger
          >
        </div>
        <div class="block-category-filters__panel" role="group" :aria-labelledby="titleId">
          <div class="block-category-filters__header">
            <BlockHost
              :id="titleId"
              :tag="`h${headingLevel}`"
              class="block-category-filters__title text-strong-heading-small"
              tabindex="-1"
              >{{ title }}</BlockHost
            >
            <Button
              v-if="hasClear"
              intent="ghost"
              size="sm"
              class="block-category-filters__clear"
              @click="clear"
              >{{ clearLabel }}</Button
            >
          </div>
          <FiltersBody v-bind="body" />
        </div>
        <p v-if="resultsLabel !== undefined" class="block-category-filters__status" role="status">
          {{ announcement }}
        </p>
        <div v-if="slots.default" class="block-category-filters__content"><slot /></div>
        <SheetContent
          v-if="responsive && open"
          side="start"
          size="sm"
          class="block-category-filters__sheet"
        >
          <SheetTitle class="block-category-filters__title" tabindex="-1">{{ title }}</SheetTitle>
          <FiltersBody v-bind="body" />
          <SheetFooter class="block-category-filters__footer">
            <p
              v-if="resultsLabel !== undefined"
              class="block-category-filters__results text-default-body-medium"
              role="status"
            >
              {{ resultsLabel }}
            </p>
            <Button
              v-if="hasClear"
              intent="ghost"
              size="sm"
              class="block-category-filters__clear"
              @click="clear"
              >{{ clearLabel }}</Button
            >
            <SheetClose class="btn btn--primary btn--md block-category-filters__apply">{{
              applyLabel
            }}</SheetClose>
          </SheetFooter>
        </SheetContent>
      </div>
    </component>
  </BlockHost>
</template>
