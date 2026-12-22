<!--
  What is coming up: a row each beside a date block, or a card each. Slots:
  `actions`, `no-events` (in place of the list when `events` is empty) and
  `footer`.

  The events are a list of articles. Each title is a heading one level below
  the section's; with a link, the title is the link, stretched over the whole
  event, and the action stays a button of its own above it. The date block is
  decoration: the whole date is read from a `<time>`. React's Events renders
  the same markup.
-->
<script setup lang="ts">
import { computed, useAttrs, useId } from "vue";
import { Card } from "@ui-organized/vue";
import {
  blockEventsStyles,
  blockGridStyles,
  cx,
  eventKey,
  eventsColumns,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import Section from "../Section/Section.vue";
import EventDetails from "./EventDetails.vue";
import type { EventItem, EventsProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<EventsProps>(), {
  headingLevel: 2,
  variant: "list",
  align: "start",
  as: "section",
});
const slots = defineSlots<
  BlockSlots<{
    actions?: () => unknown;
    "no-events"?: () => unknown;
    footer?: () => unknown;
  }>
>();
useBlockSlots(["actions", "no-events", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const itemLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);
const cards = computed(() => props.variant === "cards");

// An event is a link when it has somewhere to go: an `href`, or a `to` the
// block's `linkAs` can follow (React's per-link `render`).
const linked = (event: EventItem) =>
  event.href != null || (props.linkAs != null && event.to !== undefined);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockEventsStyles({ variant: props.variant, align: props.align }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  ),
);
const listClass = computed(() =>
  cx(
    cards.value && blockGridStyles({ columns: eventsColumns(props.columns), gap: "md" }),
    "block-events__list",
  ),
);
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host">
    <div class="block-events__layout">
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
      <ul v-if="events.length > 0" :class="listClass">
        <li
          v-for="(event, index) in events"
          :key="eventKey(event) || index"
          class="block-events__item"
        >
          <article :class="cx('block-event', linked(event) && 'block-event--linked')">
            <Card v-if="cards" padding="none" class="block-event__card">
              <div
                :class="
                  cx('block-event__media', event.image != null && 'block-event__media--image')
                "
              >
                <img
                  v-if="event.image != null"
                  class="block-event__image"
                  :src="event.image.src"
                  :alt="event.image.alt"
                  :width="event.image.width"
                  :height="event.image.height"
                  loading="lazy"
                  decoding="async"
                />
                <EventDetails part="date" :event="event" :level="itemLevel" :linked="false" />
              </div>
              <EventDetails
                part="rest"
                :event="event"
                :level="itemLevel"
                :linked="linked(event)"
                :link-as="linkAs"
              />
            </Card>
            <template v-else>
              <EventDetails part="date" :event="event" :level="itemLevel" :linked="false" />
              <EventDetails
                part="rest"
                :event="event"
                :level="itemLevel"
                :linked="linked(event)"
                :link-as="linkAs"
              />
            </template>
          </article>
        </li>
      </ul>
      <div v-else-if="slots['no-events']" class="block-events__empty">
        <slot name="no-events" />
      </div>
      <div v-if="slots.footer" class="block-events__footer"><slot name="footer" /></div>
    </div>
  </Section>
</template>
