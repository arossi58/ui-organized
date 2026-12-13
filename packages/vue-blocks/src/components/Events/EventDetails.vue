<!--
  One of an Events block's events, short of its frame: the date block, the
  details and the action, in that order for a row, and the date block inside
  the card's media for a card.

  The date block is the day over the month, for the eye. Hidden from a screen
  reader, which reads the whole date from the `<time>` in the details instead
  of piecing one together from two fragments.
-->
<script setup lang="ts">
import { Tag } from "@ui-organized/vue";
import { BlockHost } from "../../internal/BlockHost.js";
import BlockLink from "../../internal/BlockLink.vue";
import type { BlockLinkAs, EventItem } from "../../types.js";

defineProps<{
  event: EventItem;
  /** The title's heading level. */
  level: number;
  /** Whether the title is the event's link. */
  linked: boolean;
  /** `date` draws the date block alone; `rest` the details and the action. */
  part: "date" | "rest";
  linkAs?: BlockLinkAs;
}>();
</script>

<template>
  <div v-if="part === 'date'" class="block-event__date" aria-hidden="true">
    <span class="block-event__day text-strong-heading-small">{{ event.day }}</span>
    <span class="block-event__month text-emphasis-body-small">{{ event.month }}</span>
  </div>
  <template v-else>
    <div class="block-event__body">
      <BlockHost :tag="`h${level}`" class="block-event__title text-strong-body-large"
        ><BlockLink
          v-if="linked"
          class="block-event__link"
          :link="{
            id: event.id,
            label: event.title,
            href: event.href,
            to: event.to,
            onClick: event.onClick,
          }"
          :link-as="linkAs"
        /><template v-else>{{ event.title }}</template></BlockHost
      >
      <div v-if="event.tags != null && event.tags.length > 0" class="block-event__tags">
        <Tag
          v-for="(tag, index) in event.tags"
          :key="index"
          variant="neutral"
          appearance="subtle"
          shape="pill"
          size="sm"
          >{{ tag }}</Tag
        >
      </div>
      <ul class="block-event__facts text-default-body-medium">
        <li class="block-event__fact block-event__fact--date">
          <time :datetime="event.dateTime">{{ event.date }}</time>
        </li>
        <li v-if="event.location != null" class="block-event__fact block-event__fact--location">
          {{ event.location }}
        </li>
      </ul>
      <p v-if="event.description != null" class="block-event__description text-default-body-medium">
        {{ event.description }}
      </p>
    </div>
    <div v-if="event.action != null" class="block-event__action">
      <BlockLink :link="event.action" :link-as="linkAs" intent="secondary" size="sm" />
    </div>
  </template>
</template>
