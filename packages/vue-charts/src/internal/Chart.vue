<!-- Every framed chart: the state it holds (hidden series, chart or table view), its model and its frame. React's internal Chart is the twin. -->
<script setup lang="ts" generic="I, S extends ChartSpec">
import { computed } from "vue";
import {
  CHART_TEXT,
  type ChartModelBuilder,
  type ChartSpec,
  type ChartView,
} from "@ui-organized/charts-core";
import ChartFrame from "./ChartFrame.vue";
import { useControlled } from "./useControlled.js";

const props = withDefaults(
  defineProps<{
    kind: "line" | "area" | "bar" | "donut";
    /** charts-core's model for this kind. */
    build: ChartModelBuilder<I, S>;
    /** The props the model reads, named as the component names them. */
    input: I;
    label: string;
    description?: string;
    captionVisible?: boolean;
    legendLabel?: string;
    view?: ChartView;
    defaultView?: ChartView;
    tableToggle?: boolean;
    tableToggleLabel?: string;
    loading?: boolean;
    hiddenSeries?: readonly string[];
    defaultHiddenSeries?: readonly string[];
  }>(),
  {
    description: undefined,
    captionVisible: true,
    legendLabel: CHART_TEXT.legendLabel,
    view: undefined,
    defaultView: "chart",
    tableToggle: true,
    tableToggleLabel: CHART_TEXT.tableToggleLabel,
    loading: false,
    hiddenSeries: undefined,
    defaultHiddenSeries: () => [],
  },
);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const [hidden, setHidden] = useControlled<readonly string[]>(
  () => props.hiddenSeries,
  props.defaultHiddenSeries,
  (next) => emit("update:hiddenSeries", [...next]),
);
const [view, setView] = useControlled<ChartView>(
  () => props.view,
  props.defaultView,
  (next) => emit("update:view", next),
);

const model = computed(() => props.build(props.input, hidden.value));

function toggle(key: string) {
  const next = model.value.nextHidden(key);
  if (next) setHidden(next);
}
</script>

<template>
  <ChartFrame
    :kind="props.kind"
    :spec="model.spec"
    :label="props.label"
    :description="props.description"
    :caption-visible="props.captionVisible"
    :height="model.height"
    :legend-label="props.legendLabel"
    :view="view"
    :table-toggle="props.tableToggle"
    :table-toggle-label="props.tableToggleLabel"
    :loading="props.loading"
    :legend-items="model.legendItems"
    :table="model.table"
    :is-empty="model.isEmpty"
    @view-change="setView"
    @legend-toggle="toggle"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </ChartFrame>
</template>
