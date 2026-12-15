<!-- A composer: the text field, the characters left near the limit, and its buttons. -->
<script setup lang="ts">
import { ref } from "vue";
import { Button, TextArea } from "@ui-organized/vue";
import {
  COMMENT_COMPOSER_ROWS,
  canSubmitComment,
  cx,
  isCommentSubmitKey,
  type BlockCommentThreadStatus,
  type BlockPersonData,
} from "@ui-organized/blocks-core";
import PersonAvatar from "../../internal/PersonAvatar.vue";
import type { CommentComposer } from "../../types.js";

const props = defineProps<{
  reply: boolean;
  words: CommentComposer;
  user?: BlockPersonData;
  text: string;
  sending: boolean;
  error?: string | true;
  maxLength?: number;
  remaining: string | null;
  status: BlockCommentThreadStatus;
  cancellable: boolean;
}>();
const emit = defineEmits<{ "update:text": [text: string]; submit: []; cancel: [] }>();

const form = ref<HTMLFormElement | null>(null);
defineExpose({ focus: () => form.value?.querySelector("textarea")?.focus() });

function keys(event: KeyboardEvent) {
  if (isCommentSubmitKey(event)) {
    event.preventDefault();
    emit("submit");
  } else if (event.key === "Escape" && props.cancellable) {
    event.preventDefault();
    emit("cancel");
  }
}
</script>

<template>
  <form
    ref="form"
    :class="cx('block-comment-thread__composer', reply && 'block-comment-thread__composer--reply')"
    novalidate
    @submit.prevent="emit('submit')"
  >
    <div v-if="!reply && user != null" class="block-comment-thread__composer-avatar">
      <PersonAvatar :person="user" />
    </div>
    <div class="block-comment-thread__composer-main">
      <TextArea
        class="block-comment-thread__field"
        :label="words.label"
        :placeholder="words.placeholder"
        :rows="COMMENT_COMPOSER_ROWS"
        resize="vertical"
        :maxlength="maxLength"
        :model-value="text"
        :error="error"
        @update:model-value="emit('update:text', $event)"
        @keydown="keys"
      />
      <div class="block-comment-thread__composer-actions">
        <p
          v-if="remaining != null"
          class="block-comment-thread__remaining text-default-body-small"
          role="status"
        >
          {{ remaining }}
        </p>
        <Button
          v-if="cancellable && words.cancelLabel != null"
          intent="secondary"
          size="sm"
          class="block-comment-thread__cancel"
          @click="emit('cancel')"
          >{{ words.cancelLabel }}</Button
        >
        <Button
          type="submit"
          size="sm"
          class="block-comment-thread__submit"
          :disabled="!canSubmitComment(text) || (status === 'submitting' && !sending)"
          :loading="sending"
          >{{ words.submitLabel }}</Button
        >
      </div>
    </div>
  </form>
</template>
