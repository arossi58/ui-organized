<!-- A trend at a glance, for a Stat's chart slot, named with its trend. React's Sparkline renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  CHART_CLASS,
  SPARKLINE_HEIGHT,
  describeTrend,
  type SparklineSpec,
} from "@ui-organized/charts-core";
import { usePlot } from "../../internal/usePlot.js";
import type { SparklineProps } from "../../types.js";

const props = withDefaults(defineProps<SparklineProps>(), { height: SPARKLINE_HEIGHT });
const spec = computed<SparklineSpec>(() => ({
  kind: "sparkline",
  data: props.data,
  value: props.value,
  index: props.index,
  variant: props.variant,
  color: props.color,
  height: props.height,
  valueFormat: props.valueFormat,
  locale: props.locale,
}));
const name = computed(() =>
  props.trendLabel
    ? `${props.label}, ${props.trendLabel}`
    : describeTrend(props.label, props.data, props.value, {
        valueFormat: props.valueFormat,
        locale: props.locale,
      }),
);
const plotEl = usePlot(spec);
</script>

<template>
  <div
    :class="CHART_CLASS.sparkline"
    role="img"
    :aria-label="name"
    :style="{ '--chart-height': `${props.height}px` }"
  >
    <div ref="plotEl" :class="CHART_CLASS.sparklinePlot" aria-hidden="true" />
  </div>
</template>
