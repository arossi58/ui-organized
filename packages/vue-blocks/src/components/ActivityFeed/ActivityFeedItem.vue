<!-- One row: its marker, its sentence (the link or button when it has a target), its detail and time. -->
<script setup lang="ts">
import { computed } from "vue";
import { FeaturedIcon } from "@ui-organized/vue";
import {
  activityItemMarker,
  activityItemTarget,
  activityItemTone,
  cx,
  type BlockActivityFeedVariant,
} from "@ui-organized/blocks-core";
import BlockLink from "../../internal/BlockLink.vue";
import PersonAvatar from "../../internal/PersonAvatar.vue";
import type { ActivityFeedItem, BlockLinkAs } from "../../types.js";

const props = defineProps<{
  item: ActivityFeedItem;
  variant: BlockActivityFeedVariant;
  unreadLabel: string;
  onItemActivate?: (id: string) => void;
  linkAs?: BlockLinkAs;
}>();

const marker = computed(() => activityItemMarker(props.variant, props.item));
const target = computed(() => activityItemTarget(props.item, props.onItemActivate != null));
const tone = computed(() => activityItemTone(props.item));
const link = computed(() => ({
  label: props.item.text,
  href: props.item.href,
  to: props.item.to,
  onClick: props.onItemActivate ? () => props.onItemActivate!(props.item.id) : undefined,
}));
</script>

<template>
  <li
    :class="
      cx(
        'block-activity-feed__item',
        item.unread && 'block-activity-feed__item--unread',
        target !== 'none' && 'block-activity-feed__item--linked',
      )
    "
  >
    <div v-if="marker === 'avatar' && item.actor != null" class="block-activity-feed__media">
      <PersonAvatar :person="item.actor" />
    </div>
    <div
      v-if="marker === 'icon' && item.icon != null"
      :class="variant === 'timeline' ? 'block-timeline__marker' : 'block-activity-feed__media'"
    >
      <FeaturedIcon :icon="item.icon" size="sm" :variant="tone" />
    </div>
    <div v-if="marker === 'dot'" class="block-timeline__marker">
      <span :class="`block-timeline__dot block-activity-feed__dot--${tone}`" />
    </div>
    <div class="block-activity-feed__content">
      <p class="block-activity-feed__text text-default-body-medium">
        <template v-if="target === 'none'">{{ item.text }}</template>
        <BlockLink v-else class="block-activity-feed__link" :link="link" :link-as="linkAs" />
      </p>
      <p v-if="item.detail != null" class="block-activity-feed__detail text-default-body-small">
        {{ item.detail }}
      </p>
      <time class="block-activity-feed__date text-default-body-small" :datetime="item.dateTime">{{
        item.date
      }}</time>
    </div>
    <span v-if="item.unread" class="block-activity-feed__unread"
      ><span class="block-activity-feed__sr">{{ unreadLabel }}</span></span
    >
  </li>
</template>
