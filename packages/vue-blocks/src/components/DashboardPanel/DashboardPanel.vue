<!--
  One card of a dashboard: a title, a control that picks the period, the
  page's actions, a few headline figures, and a body that is the page's own
  chart, table or list. Slots: the default slot (the body), `actions`,
  `loading`, `empty`, `error` and `footer`.

  It loads nothing. `state` says what the body shows: the default slot, a
  skeleton while `loading` (when the body is also marked busy and the default
  slot is not rendered at all), or the page's own `empty` or `error` content.
  Picking a range is reported through `rangeChange`; fetching is the page's.

  A figure's change takes its colour from whether it is good news, not from
  its direction, and never says so by colour alone: an arrow and a hidden word
  say which way it moved. React's DashboardPanel renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { Card, SegmentedControl, Select, Skeleton, Stat } from "@ui-organized/vue";
import {
  DASHBOARD_PANEL_SKELETON_HEIGHT,
  blockDashboardPanelStyles,
  dashboardPanelBody,
  dashboardPanelChangeLabel,
  dashboardPanelRange,
  dashboardPanelStatKey,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import type { DashboardPanelProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<DashboardPanelProps>(), {
  headingLevel: 3,
  rangeControl: "segmented",
  state: "ready",
  skeletonHeight: DASHBOARD_PANEL_SKELETON_HEIGHT,
  padding: "md",
  as: "section",
});
const emit = defineEmits<{
  "update:rangeValue": [value: string];
  rangeChange: [value: string];
}>();
const slots = defineSlots<{
  default?: () => unknown;
  actions?: () => unknown;
  loading?: () => unknown;
  empty?: () => unknown;
  error?: () => unknown;
  footer?: () => unknown;
}>();
useBlockSlots(["default", "actions", "loading", "empty", "error", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const ownRange = ref(props.defaultRangeValue);
// A range with nothing to choose from is no control.
const hasRange = computed(() => props.range != null && props.range.options.length > 0);
const chosen = computed(() =>
  props.range
    ? dashboardPanelRange(props.range.options, props.rangeValue ?? ownRange.value)
    : undefined,
);
function chooseRange(next: string) {
  if (next === chosen.value) return;
  if (props.rangeValue === undefined) ownRange.value = next;
  emit("update:rangeValue", next);
  emit("rangeChange", next);
}

const body = computed(() => dashboardPanelBody(props.state));

const host = computed(() =>
  hostAttrs(
    attrs,
    blockDashboardPanelStyles({ state: props.state, padding: props.padding }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <Card padding="none" class="block-dashboard-panel__card">
      <div class="block-dashboard-panel__header">
        <div class="block-dashboard-panel__heading">
          <BlockHost
            :id="titleId"
            :tag="`h${headingLevel}`"
            class="block-dashboard-panel__title text-strong-body-large"
            >{{ title }}</BlockHost
          >
          <p
            v-if="description != null"
            class="block-dashboard-panel__description text-default-body-small"
          >
            {{ description }}
          </p>
        </div>
        <div v-if="hasRange || slots.actions" class="block-dashboard-panel__controls">
          <div v-if="hasRange && range != null" class="block-dashboard-panel__range">
            <Select
              v-if="rangeControl === 'select'"
              variant="ghost"
              size="sm"
              :label="range.label"
              :options="range.options"
              :model-value="chosen"
              @value-change="chooseRange"
            />
            <SegmentedControl
              v-else
              size="sm"
              :aria-label="range.label"
              :items="range.options"
              :model-value="chosen"
              @value-change="chooseRange"
            />
          </div>
          <div v-if="slots.actions" class="block-dashboard-panel__actions">
            <slot name="actions" />
          </div>
        </div>
      </div>
      <ul v-if="stats != null && stats.length > 0" class="block-dashboard-panel__stats">
        <li
          v-for="stat in stats"
          :key="dashboardPanelStatKey(stat)"
          class="block-dashboard-panel__stat"
        >
          <Stat
            variant="plain"
            size="sm"
            :label="stat.label"
            :value="stat.value"
            :delta="stat.change"
            :trend="stat.trend"
            :sentiment="stat.sentiment"
            :trend-label="
              stat.trend ? dashboardPanelChangeLabel(stat.trend, changeLabels) : undefined
            "
          />
        </li>
      </ul>
      <div class="block-dashboard-panel__body" :aria-busy="state === 'loading' || undefined">
        <slot v-if="body === 'children'" />
        <slot v-else-if="body === 'loading'" name="loading"
          ><Skeleton variant="rounded" :height="skeletonHeight"
        /></slot>
        <slot v-else-if="body === 'empty'" name="empty" />
        <slot v-else name="error" />
      </div>
      <div v-if="slots.footer" class="block-dashboard-panel__footer"><slot name="footer" /></div>
    </Card>
  </BlockHost>
</template>
