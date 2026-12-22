<!--
  The products something connects to, in tiles or cards, with a category
  filter and a search box to narrow them. Slots: `actions`, `no-results`, and
  `item-logo`, scoped with `{ item, index }`, for each item that has a `logo`.

  The integrations are a list. In `grid`, a tile with an action is one link
  named by the integration's name; in `cards`, each name is a heading one level
  below the section's, and the action is the card's link. After the filter or
  the search changes, a polite live region says how many are left. React's
  Integrations renders the same markup.
-->
<script setup lang="ts">
import { computed, h, ref, useAttrs, useId, watch, type FunctionalComponent } from "vue";
import { Card, FeaturedIcon, SearchInput, SegmentedControl } from "@ui-organized/vue";
import {
  blockGridStyles,
  blockIntegrationsStyles,
  cx,
  filterIntegrations,
  integrationsColumns,
  integrationsResultsLabel,
  resolveIntegrationsCategory,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { IntegrationItem, IntegrationsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

/** The filter's first option, which shows every category. Categories go by position. */
const ALL = "all";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<IntegrationsProps>(), {
  headingLevel: 2,
  variant: "grid",
  align: "start",
  defaultCategory: null,
  defaultQuery: "",
  resultsLabel: "Results: {count}",
  filterLabel: "Category",
  as: "section",
});
const emit = defineEmits<{
  "update:category": [category: string | null];
  categoryChange: [category: string | null];
  "update:query": [query: string];
  queryChange: [query: string];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "no-results"?: () => unknown;
    "item-logo"?: (scope: { item: IntegrationItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "no-results", "item-logo"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);
const categories = computed(() => props.filter?.categories ?? []);

const ownCategory = ref<string | null>(props.defaultCategory);
const ownQuery = ref(props.defaultQuery);
// Each narrows the list only while its control is shown.
const chosen = computed(() =>
  props.filter
    ? resolveIntegrationsCategory(
        categories.value,
        props.category !== undefined ? props.category : ownCategory.value,
      )
    : null,
);
const searched = computed(() => (props.search ? (props.query ?? ownQuery.value) : ""));

// Each with its place in `items`, which is what `#item-logo` is given.
const shown = computed(() => {
  const left = new Set(
    filterIntegrations(
      props.items,
      { category: chosen.value, query: searched.value },
      categories.value,
    ),
  );
  return props.items.map((item, index) => ({ item, index })).filter(({ item }) => left.has(item));
});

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

const filterItems = computed(() => [
  { value: ALL, label: props.filter?.allLabel ?? "" },
  ...categories.value.map((entry, index) => ({ value: String(index), label: entry.label })),
]);
const filterValue = computed(() =>
  chosen.value == null
    ? ALL
    : String(categories.value.findIndex((entry) => entry.id === chosen.value)),
);
const onFilterChange = (next: string) =>
  chooseCategory(next === ALL ? null : (categories.value[Number(next)]?.id ?? null));

// Said after a change, never on the first render: the region starts empty,
// so a server render and the first client render agree.
const announcement = ref("");
watch(
  () => `${chosen.value ?? ""}\n${searched.value}`,
  () => {
    announcement.value = integrationsResultsLabel(props.resultsLabel, shown.value.length);
  },
);

const controls = computed(() => props.filter != null || props.search != null);
const cols = computed(() => integrationsColumns(props.variant, props.columns));
const listClass = computed(() =>
  props.variant === "cards"
    ? cx(blockGridStyles({ columns: cols.value, gap: "md" }), "block-integrations__list")
    : cx("block-integrations__list", `block-integrations__list--cols-${cols.value}`),
);

/** The logo, or the icon in a FeaturedIcon. Decorative: the name beside it names it. */
const Mark: FunctionalComponent<{ item: IntegrationItem; index: number }> = ({ item, index }) => {
  const logo = item.logo != null && slots["item-logo"];
  if (!logo && item.icon == null) return null;
  return h(
    "span",
    { class: "block-integration__logo", "aria-hidden": "true" },
    logo
      ? (slots["item-logo"]!({ item, index }) as never)
      : h(FeaturedIcon, { icon: item.icon!, size: "lg" }),
  );
};
Mark.props = { item: { type: Object, required: true }, index: { type: Number, required: true } };

const host = computed(() =>
  hostAttrs(
    attrs,
    blockIntegrationsStyles({ variant: props.variant, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-integrations__layout">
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
      <div class="block-integrations__body">
        <div v-if="controls" class="block-integrations__controls">
          <div v-if="filter != null" class="block-integrations__filter">
            <SegmentedControl
              :aria-label="filterLabel"
              :items="filterItems"
              :model-value="filterValue"
              @value-change="onFilterChange"
            />
          </div>
          <div v-if="search != null" class="block-integrations__search">
            <SearchInput
              :aria-label="search.label ?? 'Search'"
              :placeholder="search.placeholder"
              :model-value="searched"
              @update:model-value="changeQuery"
            />
          </div>
        </div>
        <p v-if="controls" class="block-integrations__status" role="status">{{ announcement }}</p>
        <ul v-if="shown.length > 0" :class="listClass">
          <li
            v-for="{ item, index } in shown"
            :key="item.id ?? item.name"
            class="block-integration"
          >
            <!-- A card: the logo and name, the description, then the action as a link. -->
            <Card v-if="variant === 'cards'" padding="none" class="block-integration__card">
              <div class="block-integration__header">
                <Mark :item="item" :index="index" />
                <BlockHost
                  :tag="`h${itemLevel}`"
                  class="block-integration__name text-strong-heading-small"
                  >{{ item.name }}</BlockHost
                >
              </div>
              <p
                v-if="item.description != null"
                class="block-integration__description text-default-body-medium"
              >
                {{ item.description }}
              </p>
              <div v-if="item.action != null" class="block-integration__action">
                <BlockLink :link="item.action" :link-as="linkAs" intent="link" />
              </div>
            </Card>
            <!-- A tile: the logo over the name, and the whole tile the action's
                 link when there is one. -->
            <BlockLink
              v-else-if="item.action != null"
              class="block-integration__tile"
              :link="item.action"
              :link-as="linkAs"
              ><Mark :item="item" :index="index" /><span
                class="block-integration__name text-emphasis-body-medium"
                >{{ item.name }}</span
              ></BlockLink
            >
            <div v-else class="block-integration__tile">
              <Mark :item="item" :index="index" /><span
                class="block-integration__name text-emphasis-body-medium"
                >{{ item.name }}</span
              >
            </div>
          </li>
        </ul>
        <div v-else-if="slots['no-results']" class="block-integrations__empty">
          <slot name="no-results" />
        </div>
      </div>
    </div>
  </Section>
</template>
