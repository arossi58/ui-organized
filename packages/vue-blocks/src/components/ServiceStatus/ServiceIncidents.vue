<!--
  Incidents, or maintenance windows: a titled list, or the `none` slot in
  place of an empty one. Each incident's updates are Timeline's entries (its
  list, marker and body), with no Timeline of their own. React's
  ServiceStatus draws the same group.
-->
<script setup lang="ts">
import { computed } from "vue";
import { Tag } from "@ui-organized/vue";
import { BlockHost } from "../../internal/BlockHost.js";
import ServiceStateTag from "./ServiceStateTag.vue";
import type { BlockHeadingLevel, ServiceStatusIncident, ServiceStatusState } from "../../types.js";

const props = defineProps<{
  kind: "incidents" | "maintenance";
  title?: string;
  items?: ServiceStatusIncident[];
  labels: Record<ServiceStatusState, string>;
  groupLevel: BlockHeadingLevel;
  itemLevel: BlockHeadingLevel;
}>();
const slots = defineSlots<{ none?: () => unknown }>();

const any = computed(() => props.items != null && props.items.length > 0);
</script>

<template>
  <div
    v-if="any || slots.none"
    :class="`block-service-status__group block-service-status__group--${kind}`"
  >
    <BlockHost
      v-if="title != null"
      :tag="`h${groupLevel}`"
      class="block-service-status__group-title text-strong-heading-small"
      >{{ title }}</BlockHost
    >
    <ul v-if="any" class="block-service-status__incidents">
      <li v-for="incident in items" :key="incident.id">
        <article class="block-service-status__incident">
          <div class="block-service-status__incident-head">
            <BlockHost
              :tag="`h${itemLevel}`"
              class="block-service-status__incident-title text-strong-body-large"
              >{{ incident.title }}</BlockHost
            >
            <div class="block-service-status__incident-tags">
              <ServiceStateTag :state="incident.state" :labels="labels" />
              <Tag
                v-if="incident.status != null"
                variant="neutral"
                appearance="outline"
                size="sm"
                >{{ incident.status }}</Tag
              >
            </div>
          </div>
          <p
            v-if="incident.services != null && incident.services.length > 0"
            class="block-service-status__incident-services text-default-body-small"
          >
            {{ incident.services.join(", ") }}
          </p>
          <ol v-if="incident.updates.length > 0" class="block-timeline__list">
            <li
              v-for="(update, index) in incident.updates"
              :key="index"
              class="block-timeline__entry"
            >
              <div class="block-timeline__marker"><span class="block-timeline__dot" /></div>
              <div class="block-timeline__body">
                <time
                  class="block-timeline__date text-emphasis-body-small"
                  :datetime="update.dateTime"
                  >{{ update.date }}</time
                >
                <p class="block-timeline__title text-strong-body-medium">{{ update.status }}</p>
                <p class="block-timeline__description text-default-body-medium">
                  {{ update.text }}
                </p>
              </div>
            </li>
          </ol>
        </article>
      </li>
    </ul>
    <div v-else class="block-service-status__empty text-default-body-medium">
      <slot name="none" />
    </div>
  </div>
</template>
