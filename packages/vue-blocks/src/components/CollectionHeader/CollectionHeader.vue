<!--
  The top of a listing page: its heading, one featured entry, and the controls
  that narrow the list, a tab per category and a search box. Slots: `actions`
  and `featured`.

  It owns no list. The page puts its own under it and shares the state:
  `v-model:category` and `v-model:query`. So it does no matching and draws no
  live region; the list block under it says how many entries a change left.
  React's CollectionHeader renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { SearchInput, Tabs } from "@ui-organized/vue";
import {
  FILTER_ALL,
  blockCollectionHeaderStyles,
  filterTabId,
  filterTabValue,
  resolveFilterId,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { CollectionHeaderProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "featured"]);
const props = withDefaults(defineProps<CollectionHeaderProps>(), {
  headingLevel: 1,
  align: "start",
  defaultCategory: null,
  defaultQuery: "",
  filterLabel: "Category",
  as: "section",
});
const emit = defineEmits<{
  "update:category": [category: string | null];
  categoryChange: [category: string | null];
  "update:query": [query: string];
  queryChange: [query: string];
}>();
const slots = defineSlots<{ actions?: () => unknown; featured?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const ownCategory = ref<string | null>(props.defaultCategory);
const ownQuery = ref(props.defaultQuery);
const chosen = computed(() =>
  props.categories
    ? resolveFilterId(
        props.categories,
        props.category !== undefined ? props.category : ownCategory.value,
      )
    : null,
);
const searched = computed(() => props.query ?? ownQuery.value);

function chooseCategory(next: string | null) {
  if (next === chosen.value) return;
  if (props.category === undefined) ownCategory.value = next;
  emit("update:category", next);
  emit("categoryChange", next);
}
function changeQuery(next: string) {
  if (props.query === undefined) ownQuery.value = next;
  emit("update:query", next);
  emit("queryChange", next);
}

// A tab per category, by position, after the one that shows them all. Every
// panel is empty: the stylesheet hides them.
const tabs = computed(() => [
  { value: FILTER_ALL, label: props.allLabel ?? "", content: "" },
  ...(props.categories ?? []).map((entry, index) => ({
    value: String(index),
    label: entry.label,
    content: "",
  })),
]);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCollectionHeaderStyles({ align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-collection-header__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div v-if="slots.featured" class="block-collection-header__featured">
        <slot name="featured" />
      </div>
      <div v-if="categories != null || search != null" class="block-collection-header__controls">
        <div
          v-if="categories != null"
          class="block-collection-header__filter"
          role="group"
          :aria-label="filterLabel"
        >
          <Tabs
            :tabs="tabs"
            :model-value="filterTabValue(categories, chosen)"
            @value-change="(next: string) => chooseCategory(filterTabId(categories!, next))"
          />
        </div>
        <div v-if="search != null" class="block-collection-header__search">
          <SearchInput
            :aria-label="search.label ?? 'Search'"
            :placeholder="search.placeholder"
            :model-value="searched"
            @update:model-value="changeQuery"
          />
        </div>
      </div>
    </div>
  </Section>
</template>
