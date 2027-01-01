<!-- A trend at a glance, for a Stat's chart slot, named with its trend. React's Sparkline renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import { useLocale } from "@ui-organized/vue";
import {
  CHART_CLASS,
  SPARKLINE_HEIGHT,
  sparklineModel,
  sparklineRenderer,
} from "@ui-organized/charts-core";
import { usePlot } from "../../internal/usePlot.js";
import type { SparklineProps } from "../../types.js";

const props = withDefaults(defineProps<SparklineProps>(), { height: SPARKLINE_HEIGHT });
const providerLocale = useLocale();
const model = computed(() =>
  sparklineModel({
    label: props.label,
    data: props.data,
    value: props.value,
    index: props.index,
    variant: props.variant,
    color: props.color,
    height: props.height,
    trendLabel: props.trendLabel,
    valueFormat: props.valueFormat,
    locale: props.locale || providerLocale.value,
  }),
);
const plotEl = usePlot(
  computed(() => model.value.spec),
  sparklineRenderer,
);
</script>

<template>
  <div
    :class="CHART_CLASS.sparkline"
    role="img"
    :aria-label="model.name"
    :style="{ '--chart-height': `${props.height}px` }"
  >
    <div ref="plotEl" :class="CHART_CLASS.sparklinePlot" aria-hidden="true" />
  </div>
</template>
