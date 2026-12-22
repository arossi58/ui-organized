<!--
  A heading over a row of numbers, each a Stat: a label, the number, and how it
  has moved. Slots: `actions` and `footer`.

  The numbers are a list, so a screen reader announces how many there are. A
  delta's arrow is decoration: Stat writes the direction out for a screen
  reader too. React's Metrics renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Stat } from "@ui-organized/vue";
import { blockGridStyles, blockMetricsStyles, cx, metricsColumns } from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import type { MetricsProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "footer"]);
const props = withDefaults(defineProps<MetricsProps>(), {
  headingLevel: 2,
  variant: "plain",
  align: "start",
  as: "section",
});
const slots = defineSlots<{ actions?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const host = computed(() =>
  hostAttrs(
    attrs,
    blockMetricsStyles({ variant: props.variant, align: props.align }),
    props.title != null && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    blockGridStyles({
      columns: props.columns ?? metricsColumns(props.items.length),
      gap: props.variant === "cards" ? "md" : "lg",
    }),
    "block-metrics__list",
  ),
);
// Stat's own default is `card`, so plain has to be asked for.
const statVariant = computed(() => (props.variant === "cards" ? "card" : "plain"));
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-metrics__layout">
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
        <li v-for="item in items" :key="item.id ?? item.label" class="block-metrics__item">
          <Stat
            :label="item.label"
            :value="item.value"
            :delta="item.delta"
            :trend="item.trend"
            :sentiment="item.sentiment"
            :trend-label="item.trendLabel"
            :description="item.description"
            size="lg"
            :variant="statVariant"
          />
        </li>
      </ul>
      <div v-if="slots.footer" class="block-metrics__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
