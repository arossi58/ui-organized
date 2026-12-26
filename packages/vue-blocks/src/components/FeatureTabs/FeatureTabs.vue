<!--
  A heading over a product's features, one at a time: a row of tabs over a
  panel of text and media, or an accordion beside the open feature's media.
  Slots: `actions`, and `item-media`, scoped with `{ item, index }`, for each
  item that has `media`.

  In `tabs`, each panel's title is a heading one level below the section's.
  In `accordion`, each trigger sits in a heading at that level instead, and
  one item is always open, so the media column always has something to show.
  React's FeatureTabs renders the same markup.
-->
<script setup lang="ts">
import { computed, h, ref, useAttrs, useId, type FunctionalComponent } from "vue";
import { Accordion, Icon, Tabs } from "@ui-organized/vue";
import {
  blockFeatureTabsStyles,
  featureTabsIndex,
  featureTabsValue,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import { keyedParts } from "../../internal/keyed.js";
import Section from "../Section/Section.vue";
import type { FeatureTabsItem, FeatureTabsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<FeatureTabsProps>(), {
  headingLevel: 2,
  variant: "tabs",
  mediaPosition: "end",
  align: "start",
  as: "section",
});
const emit = defineEmits<{
  "update:value": [value: string];
  valueChange: [value: string];
}>();
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "item-media"?: (scope: { item: FeatureTabsItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "item-media"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);

// The block takes and reports items' values; the Tabs and the Accordion
// underneath are keyed by position (see blocks-core's feature-tabs.ts).
const values = computed(() => props.items.map(featureTabsValue));
const ownValue = ref(props.defaultValue);
const selected = computed(() => featureTabsIndex(values.value, props.value ?? ownValue.value));
function select(index: number) {
  const next = values.value[index];
  if (next === undefined || index === selected.value) return;
  if (props.value === undefined) ownValue.value = next;
  emit("update:value", next);
  emit("valueChange", next);
}

/** Whether an item's media is drawn: it has `media`, and the block an `#item-media`. */
const hasMedia = (item: FeatureTabsItem) => item.media != null && !!slots["item-media"];

// Tabs and Accordion take each label and panel as a component, so the parts
// are drawn in render functions, each running the slot whenever it renders.
const label = (item: FeatureTabsItem) =>
  h("span", { class: "block-feature-tabs__label" }, [
    item.icon != null ? h(Icon, { name: item.icon, size: 20 }) : null,
    item.label,
  ]);
const action = (item: FeatureTabsItem) =>
  item.action != null
    ? h("div", { class: "block-feature-tabs__action" }, [
        h(BlockLink, { link: item.action, linkAs: props.linkAs, intent: "link" }),
      ])
    : null;
const media = (item: FeatureTabsItem, index: number, key?: number) =>
  hasMedia(item)
    ? h("div", { key, class: "block-feature-tabs__media" }, [
        slots["item-media"]!({ item, index }) as never,
      ])
    : null;

// Each item's parts are kept by its place, as the Tabs and the Accordion key
// them, so equal items in new objects redraw the parts and remount nothing.
const tabParts = keyedParts(
  () => props.items,
  (_, index) => String(index),
  {
    label,
    panel: (item, index) =>
      h("div", { class: "block-feature-tabs__panel" }, [
        h("div", { class: "block-feature-tabs__text" }, [
          item.title != null
            ? h(
                `h${itemLevel.value}`,
                { class: "block-feature-tabs__title text-strong-heading-medium" },
                item.title,
              )
            : null,
          item.description != null
            ? h(
                "p",
                { class: "block-feature-tabs__description text-default-body-large" },
                item.description,
              )
            : null,
          action(item),
        ]),
        media(item, index),
      ]),
  },
);
const tabs = computed(() =>
  tabParts.value.map(({ index, parts }) => ({
    value: String(index),
    label: parts.label,
    content: parts.panel,
  })),
);

const accordionParts = keyedParts(
  () => props.items,
  (_, index) => String(index),
  {
    title: label,
    panel: (item, index) =>
      h("div", { class: "block-feature-tabs__panel" }, [
        item.description != null
          ? h(
              "p",
              { class: "block-feature-tabs__description text-default-body-medium" },
              item.description,
            )
          : null,
        action(item),
        media(item, index),
      ]),
  },
);
const accordionItems = computed(() =>
  accordionParts.value.map(({ index, parts }) => ({
    value: String(index),
    title: parts.title,
    content: parts.panel,
  })),
);
// The column beside the accordion: the open item's media, drawn afresh when
// the selection changes.
const Aside: FunctionalComponent = () => {
  const item = props.items[selected.value];
  return item ? media(item, selected.value, selected.value) : null;
};
// Accordion's triggers sit in headings of level 2 to 6: under a level 1
// section with no title, they stay at 2.
const triggerLevel = computed(() => Math.max(itemLevel.value, 2) as 2 | 3 | 4 | 5 | 6);
// Controlled, and never closed: closing the open item asks for no item at
// all, which is ignored, so it stays open.
function onAccordionChange(open: string[]) {
  const next = open[0];
  if (next !== undefined) select(Number(next));
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockFeatureTabsStyles({
      variant: props.variant,
      mediaPosition: props.mediaPosition,
      align: props.align,
    }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-feature-tabs__layout">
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
      <div v-if="variant === 'accordion'" class="block-feature-tabs__split">
        <Accordion
          class="block-feature-tabs__accordion"
          size="lg"
          :multiple="false"
          :heading-level="triggerLevel"
          :model-value="selected === -1 ? [] : [String(selected)]"
          :items="accordionItems"
          @value-change="onAccordionChange"
        />
        <div v-if="items.some(hasMedia)" class="block-feature-tabs__aside"><Aside /></div>
      </div>
      <Tabs
        v-else
        class="block-feature-tabs__tabs"
        :model-value="String(selected)"
        :tabs="tabs"
        @value-change="(next: string) => select(Number(next))"
      />
    </div>
  </Section>
</template>
