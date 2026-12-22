<!--
  A list of things that happened, newest first, grouped by day: the body of an
  activity card or a notifications panel. Slots: `actions` (at the header's
  end, after mark all read), `empty` (in place of an empty feed) and `footer`.

  The block holds no items. Each group is a section named by its heading, over
  a list; flat `items` are one list. An item's sentence names who did it, so
  the actor's avatar beside it is decorative. Unread is a dot and a hidden
  word, never colour alone. An item with a target is one link or button, its
  sentence, stretched over the whole row. React's ActivityFeed renders the
  same markup.
-->
<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, useId, watch } from "vue";
import { Button, Skeleton } from "@ui-organized/vue";
import {
  ACTIVITY_FEED_LABELS,
  ACTIVITY_FEED_SKELETON_ROWS,
  activityFeedGroups,
  activityHasUnread,
  activityItemCount,
  activityUnreadCountLabel,
  blockActivityFeedStyles,
  blockHeadingLevelBelow,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import UnreadCount from "../../internal/UnreadCount.vue";
import ActivityFeedItemRow from "./ActivityFeedItem.vue";
import type { ActivityFeedProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps<ActivityFeedProps>(), {
  headingLevel: 2,
  variant: "feed",
  unreadLabel: ACTIVITY_FEED_LABELS.unread,
  unreadCountLabel: ACTIVITY_FEED_LABELS.unreadCount,
  loading: false,
  as: "section",
});
const emit = defineEmits<{ markAllRead: [] }>();
const slots = defineSlots<{
  actions?: () => unknown;
  empty?: () => unknown;
  footer?: () => unknown;
}>();
useBlockSlots(["actions", "empty", "footer"]);
const attrs = useAttrs();
const titleId = useId();

const lists = computed(() => activityFeedGroups(props.groups, props.items));
const count = computed(() => activityItemCount(lists.value));
const markAll = computed(
  () => props.markAllReadLabel != null && activityHasUnread(lists.value, props.unreadCount),
);
const level = computed(() => blockHeadingLevelBelow(props.headingLevel));
const unread = computed(() => activityUnreadCountLabel(props.unreadCountLabel, props.unreadCount));

// "Mark all as read" leaves once nothing is unread. If focus left with it, it
// moves to the first item's link or button, else stays with the page.
// The header's parent is the host: BlockHost is a functional component, which
// takes no template ref.
const header = ref<HTMLElement | null>(null);
let markedAll = false;
watch(
  markAll,
  (shown) => {
    if (shown || !markedAll) return;
    markedAll = false;
    void nextTick(() =>
      header.value?.parentElement
        ?.querySelector<HTMLElement>(".block-activity-feed__link")
        ?.focus(),
    );
  },
  { flush: "post" },
);

function markAllRead(event: MouseEvent) {
  const button = event.currentTarget as HTMLElement;
  markedAll = button === button.ownerDocument.activeElement;
  emit("markAllRead");
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockActivityFeedStyles({ variant: props.variant }),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div ref="header" class="block-activity-feed__header">
      <div class="block-activity-feed__heading">
        <div class="block-activity-feed__title-row">
          <BlockHost
            :tag="`h${headingLevel}`"
            class="block-activity-feed__title text-strong-heading-small"
            ><span :id="titleId">{{ title }}</span></BlockHost
          >
          <UnreadCount
            v-if="unread !== ''"
            class="block-activity-feed__count"
            :count="unreadCount!"
            :label="unread"
            sr-class="block-activity-feed__sr"
          />
        </div>
        <p
          v-if="description != null"
          class="block-activity-feed__description text-default-body-medium"
        >
          {{ description }}
        </p>
      </div>
      <div v-if="markAll || slots.actions" class="block-activity-feed__actions">
        <Button
          v-if="markAll"
          intent="ghost"
          size="sm"
          class="block-activity-feed__mark-read"
          @click="markAllRead"
          >{{ markAllReadLabel }}</Button
        >
        <slot name="actions" />
      </div>
    </div>
    <div class="block-activity-feed__body" :aria-busy="loading || undefined">
      <template v-for="(group, index) in lists" :key="group.id">
        <div v-if="group.title == null" class="block-activity-feed__ungrouped">
          <ul class="block-activity-feed__list">
            <ActivityFeedItemRow
              v-for="item in group.items"
              :key="item.id"
              :item="item"
              :variant="variant"
              :unread-label="unreadLabel"
              :on-item-activate="onItemActivate"
              :link-as="linkAs"
            />
          </ul>
        </div>
        <section
          v-else
          class="block-activity-feed__group"
          :aria-labelledby="`${titleId}-group-${index}`"
        >
          <BlockHost
            :id="`${titleId}-group-${index}`"
            :tag="`h${level}`"
            class="block-activity-feed__group-title text-emphasis-body-small"
            >{{ group.title }}</BlockHost
          >
          <ul class="block-activity-feed__list">
            <ActivityFeedItemRow
              v-for="item in group.items"
              :key="item.id"
              :item="item"
              :variant="variant"
              :unread-label="unreadLabel"
              :on-item-activate="onItemActivate"
              :link-as="linkAs"
            />
          </ul>
        </section>
      </template>
      <div v-if="loading" class="block-activity-feed__loading">
        <div
          v-for="index in ACTIVITY_FEED_SKELETON_ROWS"
          :key="index"
          class="block-activity-feed__skeleton"
        >
          <Skeleton variant="circle" :width="32" :height="32" />
          <Skeleton variant="text" :lines="2" />
        </div>
      </div>
      <div v-if="count === 0 && !loading && slots.empty" class="block-activity-feed__empty">
        <slot name="empty" />
      </div>
    </div>
    <div v-if="slots.footer" class="block-activity-feed__footer"><slot name="footer" /></div>
  </BlockHost>
</template>
