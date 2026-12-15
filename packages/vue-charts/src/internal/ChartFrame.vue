<!-- The frame every chart shares, the same tree React's ChartFrame renders (charts-core's frame.ts documents it). The parity gate holds the two to it. -->
<script setup lang="ts">
import { toRef, useId } from "vue";
import { EmptyState, Skeleton } from "@ui-organized/vue";
import {
  CHART_CLASS,
  CHART_TEXT,
  chartKeyClass,
  chartRootClass,
  chartScaleClass,
  type ChartFileFormat,
  focusChartSurface,
  type ChartFrameKind,
  type ChartLegendItem,
  type ChartRenderer,
  type ChartScaleLegend,
  type ChartTableModel,
  type ChartTextSize,
  type ChartPalette,
  type ChartView,
} from "@ui-organized/charts-core";
import { usePlot } from "./usePlot.js";

const props = withDefaults(
  defineProps<{
    kind: ChartFrameKind;
    spec: unknown;
    renderer: ChartRenderer<unknown>;
    label: string;
    description?: string;
    captionVisible?: boolean;
    height: number;
    textSize?: ChartTextSize;
    palette?: ChartPalette;
    legendLabel?: string;
    view: ChartView;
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
    legendItems: ChartLegendItem[] | null;
    scale?: ChartScaleLegend | null;
    table: ChartTableModel;
    isEmpty: boolean;
    readouts: boolean;
    /** A zoomable chart is zoomed: the controls offer Reset zoom. */
    zoomed?: boolean;
    zoomResetLabel?: string;
  }>(),
  {
    description: undefined,
    captionVisible: true,
    legendLabel: CHART_TEXT.legendLabel,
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
    scale: undefined,
    textSize: undefined,
    palette: undefined,
    zoomed: false,
    zoomResetLabel: CHART_TEXT.zoomResetLabel,
  },
);
const emit = defineEmits<{
  viewChange: [view: ChartView];
  legendToggle: [key: string];
  zoomReset: [];
}>();

function resetZoom(event: MouseEvent) {
  // The button goes once the chart is whole again; focus stays on the chart.
  focusChartSurface(event.currentTarget as Element);
  emit("zoomReset");
}
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

// Bound to the plot box below by name; charts-core draws into it after mount.
const plotEl = usePlot(toRef(props, "spec"), props.renderer);
// React uses useId(); this is Vue's equivalent.
const hintId = `${useId()}hint`;

// The download code loads on the first click, so a page whose charts aren't
// exportable never ships it.
function save(format: ChartFileFormat, event: MouseEvent) {
  const figure = (event.currentTarget as HTMLElement).closest("figure");
  if (!figure) return;
  void import("@ui-organized/charts-core/download").then(({ downloadChart }) =>
    downloadChart(figure, format, props.exportFilename),
  );
}
</script>

<template>
  <figure
    :class="chartRootClass(props.kind, props.textSize, props.palette)"
    :data-view="props.view"
    :aria-busy="props.loading ? 'true' : undefined"
    :style="{ '--chart-height': `${props.height}px` }"
  >
    <figcaption
      :class="
        props.captionVisible ? CHART_CLASS.caption : `${CHART_CLASS.caption} ${CHART_CLASS.srOnly}`
      "
    >
      <span :class="CHART_CLASS.label">{{ props.label }}</span>
      <span v-if="$slots.description || props.description" :class="CHART_CLASS.description">
        <slot name="description">{{ props.description }}</slot>
      </span>
    </figcaption>
    <div
      v-if="props.legendItems || props.scale || props.zoomed || props.tableToggle || props.exportable"
      :class="CHART_CLASS.controls"
    >
      <ul v-if="props.legendItems" :class="CHART_CLASS.legend" :aria-label="props.legendLabel">
        <li v-for="item in props.legendItems" :key="item.key">
          <button
            type="button"
            :class="CHART_CLASS.legendItem"
            :aria-pressed="!item.hidden"
            :aria-disabled="item.locked ? 'true' : undefined"
            :data-series="item.key"
            @click="!item.locked && emit('legendToggle', item.key)"
          >
            <span
              :class="chartKeyClass(item.shape)"
              aria-hidden="true"
              :style="{ '--chart-key-color': item.colorVar }"
            />
            <span :class="CHART_CLASS.legendLabel">{{ item.label }}</span>
          </button>
        </li>
      </ul>
      <div v-if="props.scale" :class="chartScaleClass(props.scale.kind)">
        <span class="chart__scale-label">{{ props.scale.label }}</span>
        <span class="chart__scale-ramp" aria-hidden="true">
          <span
            v-for="color in props.scale.colors"
            :key="color"
            class="chart__scale-step"
            :style="{ '--chart-key-color': color }"
          />
        </span>
        <span class="chart__scale-low">{{ props.scale.low }}</span>
        <span v-if="props.scale.middle !== undefined" class="chart__scale-middle">{{
          props.scale.middle
        }}</span>
        <span class="chart__scale-high">{{ props.scale.high }}</span>
      </div>
      <button v-if="props.zoomed" type="button" :class="CHART_CLASS.zoomReset" @click="resetZoom">
        {{ props.zoomResetLabel }}
      </button>
      <button
        v-if="props.tableToggle"
        type="button"
        :class="CHART_CLASS.viewToggle"
        :aria-pressed="props.view === 'table'"
        @click="emit('viewChange', props.view === 'table' ? 'chart' : 'table')"
      >
        {{ props.tableToggleLabel }}
      </button>
      <div
        v-if="props.exportable"
        :class="CHART_CLASS.export"
        role="group"
        :aria-label="props.exportLabel"
      >
        <button
          type="button"
          :class="CHART_CLASS.exportButton"
          data-format="svg"
          @click="save('svg', $event)"
        >
          {{ props.exportSvgLabel }}
        </button>
        <button
          type="button"
          :class="CHART_CLASS.exportButton"
          data-format="png"
          @click="save('png', $event)"
        >
          {{ props.exportPngLabel }}
        </button>
      </div>
    </div>
    <div v-if="props.loading && props.isEmpty" :class="CHART_CLASS.status">
      <Skeleton variant="rounded" width="100%" height="100%" />
    </div>
    <div v-else-if="props.isEmpty" :class="CHART_CLASS.status">
      <slot name="empty"><EmptyState size="sm" title="No data" /></slot>
    </div>
    <div :class="CHART_CLASS.stage">
      <div ref="plotEl" :class="CHART_CLASS.plot" aria-hidden="true" />
      <template v-if="props.keyboard && props.readouts">
        <div
          :class="CHART_CLASS.focus"
          tabindex="0"
          role="application"
          :aria-label="props.label"
          :aria-describedby="hintId"
        />
        <span :id="hintId" hidden>{{ props.keyboardHint }}</span>
        <div
          :class="`${CHART_CLASS.live} ${CHART_CLASS.srOnly}`"
          aria-live="polite"
          aria-atomic="true"
        />
      </template>
    </div>
    <div :class="CHART_CLASS.tableWrap">
      <table :class="CHART_CLASS.table">
        <caption :class="CHART_CLASS.srOnly">
          {{
            props.label
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ props.table.indexLabel }}</th>
            <th v-for="column in props.table.columns" :key="column.key" scope="col">
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in props.table.rows" :key="row.key">
            <th scope="row">{{ row.header }}</th>
            <td v-for="(cell, i) in row.cells" :key="props.table.columns[i]?.key ?? i">
              {{ cell }}
            </td>
          </tr>
        </tbody>
        <tfoot v-if="props.table.footnotes?.length">
          <tr v-for="note in props.table.footnotes" :key="note.key">
            <th scope="row">{{ note.header }}</th>
            <td :colspan="props.table.columns.length">{{ note.text }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </figure>
</template>
