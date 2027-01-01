<!-- Every framed chart: the state it holds (hidden series, chart or table view), its model and its frame. React's internal Chart is the twin. -->
<script setup lang="ts" generic="I, S">
import { computed, ref } from "vue";
import { useLocale } from "@ui-organized/vue";
import {
  CHART_TEXT,
  chartKeyboardHint,
  zoomEnabled,
  type ChartZoomLoader,
  type ChartZoomRange,
  type ChartFrameKind,
  type ChartModelBuilder,
  type ChartRenderer,
  type ChartTextSize,
  type ChartPalette,
  type ChartView,
} from "@ui-organized/charts-core";
import ChartFrame from "./ChartFrame.vue";
import { useControlled } from "./useControlled.js";

const props = withDefaults(
  defineProps<{
    kind: ChartFrameKind;
    /** charts-core's model for this kind. */
    build: ChartModelBuilder<I, S>;
    /** charts-core's renderer for this kind, which draws the model's spec. */
    renderer: ChartRenderer<S>;
    /** The props the model reads, named as the component names them. */
    input: I;
    label: string;
    description?: string;
    captionVisible?: boolean;
    textSize?: ChartTextSize;
    palette?: ChartPalette;
    legendLabel?: string;
    view?: ChartView;
    defaultView?: ChartView;
    tableToggle?: boolean;
    tableToggleLabel?: string;
    exportable?: boolean;
    exportFilename?: string;
    exportLabel?: string;
    exportSvgLabel?: string;
    exportPngLabel?: string;
    keyboard?: boolean;
    keyboardHint?: string;
    loading?: boolean;
    hiddenSeries?: readonly string[];
    defaultHiddenSeries?: readonly string[];
    zoom?: boolean;
    zoomRange?: ChartZoomRange | null;
    defaultZoomRange?: ChartZoomRange | null;
    zoomResetLabel?: string;
  }>(),
  {
    description: undefined,
    captionVisible: true,
    textSize: undefined,
    palette: undefined,
    legendLabel: CHART_TEXT.legendLabel,
    view: undefined,
    defaultView: "chart",
    tableToggle: true,
    tableToggleLabel: CHART_TEXT.tableToggleLabel,
    exportable: false,
    exportFilename: undefined,
    exportLabel: CHART_TEXT.exportLabel,
    exportSvgLabel: CHART_TEXT.exportSvgLabel,
    exportPngLabel: CHART_TEXT.exportPngLabel,
    keyboard: true,
    keyboardHint: CHART_TEXT.keyboardHint,
    loading: false,
    hiddenSeries: undefined,
    defaultHiddenSeries: () => [],
    zoom: false,
    zoomRange: undefined,
    defaultZoomRange: null,
    zoomResetLabel: undefined,
  },
);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
  "update:zoomRange": [range: ChartZoomRange | null];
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

// Brush and zoom live in a chunk of their own, fetched the first time a chart
// turns `zoom` on; a page whose charts never zoom never loads it.
const loadZoom: ChartZoomLoader = () => import("@ui-organized/charts-core/zoom");
// null is a range ("every row"), so only undefined means "not bound".
const ownRange = ref<ChartZoomRange | null>(props.defaultZoomRange);
const range = computed(() => (props.zoomRange === undefined ? ownRange.value : props.zoomRange));
function setRange(next: ChartZoomRange | null) {
  if (props.zoomRange === undefined) ownRange.value = next;
  emit("update:zoomRange", next);
}

// The chart's own `locale`, else the nearest LocaleProvider's (en-US with
// none), so a server and its readers write the same text.
const providerLocale = useLocale();
// The palette is a frame prop, but a chart that folds its categories to the
// palette's size (a donut, a waffle) reads it in its model too.
const model = computed(() => {
  const locale = (props.input as { locale?: string }).locale || providerLocale.value;
  let next: I = { ...props.input, locale };
  if (props.palette) next = { ...next, palette: props.palette };
  if (props.zoom) {
    next = {
      ...next,
      zoom: true,
      zoomRange: range.value,
      onZoomRangeChange: setRange,
      loadZoom,
    };
  }
  return props.build(next, hidden.value);
});
const zoomable = computed(() =>
  zoomEnabled({
    zoom: props.zoom,
    orientation: (props.input as { orientation?: unknown }).orientation,
  }),
);

function toggle(key: string) {
  const next = model.value.nextHidden(key);
  if (next) setHidden(next);
}
</script>

<template>
  <ChartFrame
    :kind="props.kind"
    :spec="model.spec"
    :renderer="props.renderer"
    :label="props.label"
    :description="props.description"
    :caption-visible="props.captionVisible"
    :height="model.height"
    :text-size="props.textSize"
    :palette="props.palette"
    :legend-label="props.legendLabel"
    :view="view"
    :table-toggle="props.tableToggle"
    :table-toggle-label="props.tableToggleLabel"
    :exportable="props.exportable"
    :export-filename="props.exportFilename"
    :export-label="props.exportLabel"
    :export-svg-label="props.exportSvgLabel"
    :export-png-label="props.exportPngLabel"
    :keyboard="props.keyboard"
    :keyboard-hint="chartKeyboardHint(props.keyboardHint, zoomable)"
    :loading="props.loading"
    :zoomed="zoomable && range !== null"
    :zoom-reset-label="props.zoomResetLabel"
    :legend-items="model.legendItems"
    :scale="model.scale"
    :table="model.table"
    :is-empty="model.isEmpty"
    :readouts="model.readouts"
    @view-change="setView"
    @legend-toggle="toggle"
    @zoom-reset="setRange(null)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </ChartFrame>
</template>
