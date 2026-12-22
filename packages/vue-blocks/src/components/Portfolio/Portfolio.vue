<!--
  A heading over projects, in equal cells or a masonry, with a category filter
  to narrow them. Slots: `actions` and `no-results`.

  The projects are a list, and each is an article whose title is a heading one
  level below the section's. A project with a link is one link, its title,
  stretched over the whole card. The filter is a row of tabs, and the chosen
  tab's panel holds the list; after it changes, a polite live region says how
  many projects are left. React's Portfolio renders the same markup.
-->
<script setup lang="ts">
import { computed, h, markRaw, ref, useAttrs, useId, watch, type FunctionalComponent } from "vue";
import { Tabs } from "@ui-organized/vue";
import {
  FILTER_ALL,
  blockPortfolioListStyles,
  blockPortfolioStyles,
  filterCountLabel,
  filterPortfolio,
  filterTabId,
  filterTabValue,
  portfolioKey,
  resolveFilterId,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockEntry from "../../internal/BlockEntry.vue";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { BlockHeadingLevel, PortfolioProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "no-results"]);
const props = withDefaults(defineProps<PortfolioProps>(), {
  headingLevel: 2,
  variant: "grid",
  columns: 3,
  aspectRatio: "landscape",
  align: "start",
  defaultCategory: null,
  filterLabel: "Category",
  resultsLabel: "Results: {count}",
  as: "section",
});
const emit = defineEmits<{
  "update:category": [category: string | null];
  categoryChange: [category: string | null];
}>();
const slots = defineSlots<{ actions?: () => unknown; "no-results"?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(
  () =>
    (hasTitle.value
      ? Math.min(props.headingLevel + 1, 6)
      : props.headingLevel) as BlockHeadingLevel,
);
const categories = computed(() => props.filter?.categories ?? []);

const ownCategory = ref<string | null>(props.defaultCategory);
// A category narrows the list only while the filter is shown.
const chosen = computed(() =>
  props.filter
    ? resolveFilterId(
        categories.value,
        props.category !== undefined ? props.category : ownCategory.value,
      )
    : null,
);
const shown = computed(() => filterPortfolio(props.items, chosen.value));

function chooseCategory(next: string | null) {
  if (next === chosen.value) return;
  if (props.category === undefined) ownCategory.value = next;
  emit("update:category", next);
  emit("categoryChange", next);
}

// Said after a change, never on the first render: the region starts empty,
// so a server render and the first client render agree.
const announcement = ref("");
watch(chosen, () => {
  announcement.value = filterCountLabel(props.resultsLabel, shown.value.length);
});

/** The projects, or `#no-results` when there are none to show. */
const List: FunctionalComponent = () =>
  shown.value.length > 0
    ? h(
        "ul",
        { class: blockPortfolioListStyles({ variant: props.variant, columns: props.columns }) },
        shown.value.map((item) =>
          h(
            "li",
            { key: portfolioKey(item, props.items.indexOf(item)), class: "block-portfolio__item" },
            h(BlockEntry, {
              layout: "stacked",
              level: itemLevel.value,
              image: item.image,
              tags: item.tags,
              tagsFirst: false,
              title: item.title,
              text: item.description,
              link: item,
              linkAs: props.linkAs,
            }),
          ),
        ),
      )
    : slots["no-results"]
      ? h("div", { class: "block-portfolio__empty" }, slots["no-results"]() as never)
      : null;
const Panel = markRaw(List);

// The filter's first tab shows every category. Categories go by position.
const selected = computed(() => filterTabValue(categories.value, chosen.value));
// Only the chosen tab's panel holds the list: the others are hidden, and stay
// empty.
const tabs = computed(() =>
  [
    { value: FILTER_ALL, label: props.filter?.allLabel ?? "" },
    ...categories.value.map((entry, index) => ({ value: String(index), label: entry.label })),
  ].map((tab) => ({ ...tab, content: tab.value === selected.value ? Panel : "" })),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockPortfolioStyles({
      variant: props.variant,
      align: props.align,
      aspectRatio: props.aspectRatio,
    }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-portfolio__layout">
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
      <div class="block-portfolio__body">
        <template v-if="filter != null">
          <div class="block-portfolio__filter" role="group" :aria-label="filterLabel">
            <Tabs
              class="block-portfolio__tabs"
              :model-value="selected"
              :tabs="tabs"
              @value-change="(next: string) => chooseCategory(filterTabId(categories, next))"
            />
          </div>
          <p class="block-portfolio__status" role="status">{{ announcement }}</p>
        </template>
        <List v-else />
      </div>
    </div>
  </Section>
</template>
