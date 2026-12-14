<!-- One conversation: its avatar, its title (the button), the time, the preview, its badge and unread count. -->
<script setup lang="ts">
import { computed } from "vue";
import { Tag } from "@ui-organized/vue";
import { conversationUnreadLabel, cx } from "@ui-organized/blocks-core";
import PersonAvatar from "../../internal/PersonAvatar.vue";
import UnreadCount from "../../internal/UnreadCount.vue";
import type { ChatPanelConversation } from "../../types.js";

const props = defineProps<{
  conversation: ChatPanelConversation;
  current: boolean;
  unreadCountLabel: string;
}>();
const emit = defineEmits<{ open: [] }>();

const unread = computed(() =>
  conversationUnreadLabel(props.unreadCountLabel, props.conversation.unread),
);
</script>

<template>
  <li
    :class="
      cx(
        'block-chat-panel__conversation',
        current && 'block-chat-panel__conversation--current',
        unread !== '' && 'block-chat-panel__conversation--unread',
      )
    "
    :data-conversation-id="conversation.id"
  >
    <div v-if="conversation.person != null" class="block-chat-panel__conversation-media">
      <PersonAvatar :person="conversation.person" />
    </div>
    <div class="block-chat-panel__conversation-main">
      <div class="block-chat-panel__conversation-top">
        <button
          type="button"
          class="block-chat-panel__conversation-button text-emphasis-body-medium"
          :aria-current="current ? 'true' : undefined"
          @click="emit('open')"
        >
          {{ conversation.title }}
        </button>
        <time
          v-if="conversation.date != null"
          class="block-chat-panel__conversation-date text-default-body-small"
          :datetime="conversation.dateTime"
          >{{ conversation.date }}</time
        >
      </div>
      <p
        v-if="conversation.preview != null"
        class="block-chat-panel__conversation-preview text-default-body-small"
      >
        {{ conversation.preview }}
      </p>
    </div>
    <div
      v-if="conversation.badge != null || unread !== ''"
      class="block-chat-panel__conversation-end"
    >
      <Tag
        v-if="conversation.badge != null"
        :variant="conversation.badgeTone ?? 'neutral'"
        appearance="subtle"
        size="sm"
        >{{ conversation.badge }}</Tag
      >
      <UnreadCount
        v-if="unread !== ''"
        class="block-chat-panel__unread"
        :count="conversation.unread!"
        :label="unread"
        sr-class="block-chat-panel__sr"
      />
    </div>
  </li>
</template>
