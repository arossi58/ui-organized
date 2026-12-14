<!-- One comment: its author's avatar, name, badge and time, its text, and its buttons. -->
<script setup lang="ts">
import { Button, Tag } from "@ui-organized/vue";
import PersonAvatar from "../../internal/PersonAvatar.vue";
import type { CommentThreadComment } from "../../types.js";

defineProps<{
  comment: CommentThreadComment;
  replyLabel?: string;
  replyOpen: boolean;
  deleteLabel?: string;
  deleteText?: string;
}>();
const emit = defineEmits<{ reply: []; remove: [] }>();
</script>

<template>
  <div class="block-comment-thread__item">
    <div class="block-comment-thread__avatar"><PersonAvatar :person="comment.author" /></div>
    <div class="block-comment-thread__main">
      <div class="block-comment-thread__meta">
        <span class="block-comment-thread__author text-emphasis-body-small">{{
          comment.author.name
        }}</span>
        <Tag
          v-if="comment.badge != null"
          variant="brand"
          appearance="subtle"
          size="sm"
          class="block-comment-thread__badge"
          >{{ comment.badge }}</Tag
        >
        <time
          class="block-comment-thread__date text-default-body-small"
          :datetime="comment.dateTime"
          >{{ comment.date }}</time
        >
        <span
          v-if="comment.edited != null"
          class="block-comment-thread__edited text-default-body-small"
          >{{ comment.edited }}</span
        >
      </div>
      <p class="block-comment-thread__body text-default-body-medium">{{ comment.body }}</p>
      <div v-if="replyLabel != null || deleteLabel != null" class="block-comment-thread__actions">
        <Button
          v-if="replyLabel != null"
          intent="ghost"
          size="sm"
          class="block-comment-thread__reply"
          :aria-expanded="replyOpen"
          @click="emit('reply')"
          >{{ replyLabel }}</Button
        >
        <Button
          v-if="deleteLabel != null"
          intent="ghost"
          size="sm"
          class="block-comment-thread__delete"
          :aria-label="deleteLabel"
          @click="emit('remove')"
          >{{ deleteText }}</Button
        >
      </div>
    </div>
  </div>
</template>
