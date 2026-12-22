<!--
  The body of a public status page: an overall banner, each service with its
  state and its history as a row of ticks, then incidents and planned
  maintenance. Slots: `actions`, `no-incidents` and `footer`.

  A state is never shown by colour alone. Each service says its state in the
  page's own words (`stateLabels`) in a Tag with an icon, each tick is named
  by its label and says it again in a tooltip, and the legend puts a word
  beside every tick colour. A row of ticks is one stop in the tab order, with
  the arrow keys between its ticks. The block fetches nothing and works
  nothing out: every state, figure and date arrives as data. React's
  ServiceStatus renders the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Icon, internalGlyph as glyph } from "@ui-organized/vue";
import {
  SERVICE_STATE_ICONS,
  SERVICE_STATE_TONES,
  blockServiceOverallStyles,
  blockServiceStatusStyles,
  blockServiceSwatchStyles,
  serviceHeadingLevels,
  serviceLegendShown,
  serviceLegendStates,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import ServiceIncidents from "./ServiceIncidents.vue";
import ServiceStateTag from "./ServiceStateTag.vue";
import ServiceTicks from "./ServiceTicks.vue";
import type { ServiceStatusProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
// `legend` defaults to undefined: Vue casts an absent Boolean prop to false,
// and the legend shows unless it is turned off.
const props = withDefaults(defineProps<ServiceStatusProps>(), {
  headingLevel: 2,
  legend: undefined,
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "no-incidents"?: () => unknown;
    footer?: () => unknown;
  }>
>();
useBlockSlots(["actions", "no-incidents", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
const levels = computed(() => serviceHeadingLevels(props.headingLevel, hasTitle.value));

const host = computed(() =>
  hostAttrs(
    attrs,
    blockServiceStatusStyles(),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-service-status__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div
        v-if="overall != null"
        :class="blockServiceOverallStyles({ tone: SERVICE_STATE_TONES[overall.state] })"
      >
        <span class="block-service-status__overall-icon"
          ><Icon :name="glyph(SERVICE_STATE_ICONS[overall.state])" :size="24"
        /></span>
        <div class="block-service-status__overall-text">
          <p class="block-service-status__overall-title text-strong-heading-small">
            {{ overall.title }}
          </p>
          <p
            v-if="overall.description != null"
            class="block-service-status__overall-description text-default-body-medium"
          >
            {{ overall.description }}
          </p>
        </div>
        <p
          v-if="overall.updated != null"
          class="block-service-status__updated text-default-body-small"
        >
          <time :datetime="overall.updatedDateTime">{{ overall.updated }}</time>
        </p>
      </div>
      <div class="block-service-status__group block-service-status__group--services">
        <BlockHost
          v-if="servicesTitle != null"
          :tag="`h${levels.group}`"
          class="block-service-status__group-title text-strong-heading-small"
          >{{ servicesTitle }}</BlockHost
        >
        <ul class="block-service-status__services">
          <li v-for="service in services" :key="service.id" class="block-service-status__service">
            <div class="block-service-status__service-head">
              <div class="block-service-status__service-text">
                <p class="block-service-status__service-name text-strong-body-large">
                  {{ service.name }}
                </p>
                <p
                  v-if="service.description != null"
                  class="block-service-status__service-description text-default-body-small"
                >
                  {{ service.description }}
                </p>
              </div>
              <ServiceStateTag :state="service.state" :labels="stateLabels" />
            </div>
            <ServiceTicks
              v-if="service.ticks != null && service.ticks.length > 0"
              :name="service.name"
              :ticks="service.ticks"
            />
            <p
              v-if="service.uptime != null"
              class="block-service-status__uptime text-default-body-small"
            >
              {{ service.uptime }}
            </p>
          </li>
        </ul>
        <ul
          v-if="serviceLegendShown(legend, services)"
          class="block-service-status__legend text-default-body-small"
        >
          <li
            v-for="state in serviceLegendStates(services, noDataLabel != null)"
            :key="state"
            class="block-service-status__legend-item"
          >
            <span :class="blockServiceSwatchStyles({ state })" aria-hidden="true" />{{
              state === "no-data" ? noDataLabel : stateLabels[state]
            }}
          </li>
        </ul>
      </div>
      <ServiceIncidents
        kind="incidents"
        :title="incidentsTitle"
        :items="incidents"
        :labels="stateLabels"
        :group-level="levels.group"
        :item-level="levels.incident(incidentsTitle != null)"
      >
        <template v-if="slots['no-incidents']" #none><slot name="no-incidents" /></template>
      </ServiceIncidents>
      <ServiceIncidents
        kind="maintenance"
        :title="maintenanceTitle"
        :items="maintenance"
        :labels="stateLabels"
        :group-level="levels.group"
        :item-level="levels.incident(maintenanceTitle != null)"
      />
      <div v-if="slots.footer" class="block-service-status__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
