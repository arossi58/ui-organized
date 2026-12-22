<!--
  A heading over a grid of features: plain text, cards, or a bento of cards of
  different sizes. Slots: `actions`, `footer`, and `item-media`, scoped with
  `{ item, index }`, for each item that has `media`.

  The features are a list, so a screen reader announces how many there are, and
  each title is a heading one level below the section's. React's FeatureGrid
  renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { FeaturedIcon } from "@ui-organized/vue";
import {
  blockFeatureGridStyles,
  blockGridStyles,
  cx,
  featureSpanClass,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import { FeatureFrame } from "./FeatureFrame.js";
import type { FeatureGridProps, FeatureItem } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<FeatureGridProps>(), {
  headingLevel: 2,
  columns: 3,
  variant: "plain",
  align: "start",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    footer?: () => unknown;
    "item-media"?: (scope: { item: FeatureItem; index: number }) => unknown;
  }>
>();
useBlockSlots(["actions", "footer", "item-media"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);
const carded = computed(() => props.variant !== "plain");

const host = computed(() =>
  hostAttrs(
    attrs,
    blockFeatureGridStyles({ variant: props.variant, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    blockGridStyles({ columns: props.columns, gap: carded.value ? "md" : "lg" }),
    "block-feature-grid__list",
  ),
);
const itemClass = (item: FeatureItem) =>
  cx("block-feature", props.variant === "bento" && featureSpanClass(item.span, props.columns));
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-feature-grid__layout">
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
      <ul :class="listClass">
        <li v-for="(item, index) in items" :key="item.id ?? item.title" :class="itemClass(item)">
          <FeatureFrame :card="carded">
            <div v-if="item.media != null && slots['item-media']" class="block-feature__media">
              <slot name="item-media" :item="item" :index="index" />
            </div>
            <div class="block-feature__body">
              <div v-if="item.icon != null" class="block-feature__icon">
                <FeaturedIcon :icon="item.icon" size="lg" />
              </div>
              <BlockHost
                :tag="`h${itemLevel}`"
                class="block-feature__title text-strong-heading-small"
                >{{ item.title }}</BlockHost
              >
              <p
                v-if="item.description != null"
                class="block-feature__description text-default-body-medium"
              >
                {{ item.description }}
              </p>
              <div v-if="item.action != null" class="block-feature__action">
                <BlockLink :link="item.action" :link-as="linkAs" intent="link" />
              </div>
            </div>
          </FeatureFrame>
        </li>
      </ul>
      <div v-if="slots.footer" class="block-feature-grid__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
