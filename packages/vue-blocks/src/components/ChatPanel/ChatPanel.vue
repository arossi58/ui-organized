<!--
  A conversation list beside a message thread with a composer: an inbox, a
  support chat, an AI assistant. Slots: `list-actions`, `list-header`,
  `empty-conversations`, `thread-actions`, `empty-messages`, `composer-tools`,
  `aside`, and the scoped `message-content` and `message-actions`, given
  `{ message }` for each message (a `message-content` that draws nothing for
  a message keeps its bubble).

  The block holds no messages. Opening a conversation emits
  `conversationChange` (and `update:conversationId`), sending `messageSend`;
  the caller adds the message and sets `status` while a reply is on its way.
  The thread is the library MessageScroller (a log named by the thread's
  title, which follows new messages while the reader is at the end), the
  composer the library PromptInput (Enter sends, Shift+Enter breaks a line).

  Below 45rem of its own width a `split` panel shows the list or the thread,
  never both: opening a conversation shows the thread and moves focus to its
  heading, and Back returns to the list and to that conversation. React's
  ChatPanel renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from "vue";
import {
  Button,
  Marker,
  MessageScroller,
  PromptInput,
  internalGlyph as glyph,
} from "@ui-organized/vue";
import {
  CHAT_PANEL_LABELS,
  blockChatPanelStyles,
  blockHeadingLevelBelow,
  chatBusy,
  chatConversation,
  chatLogLabel,
  chatPromptStatus,
  chatSuggestionText,
  chatView,
  type BlockChatView,
} from "@ui-organized/blocks-core";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import ChatPanelConversation from "./ChatPanelConversation.vue";
import ChatPanelMessage from "./ChatPanelMessage.js";
import type { ChatPanelMessage as ChatMessageData, ChatPanelProps } from "../../types.js";
import { useBlockSlots, type BlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
// `disabled` defaults to false and the two ids to undefined (not held).
const props = withDefaults(defineProps<ChatPanelProps>(), {
  layout: "split",
  headingLevel: 2,
  conversations: () => [],
  conversationId: undefined,
  defaultConversationId: undefined,
  unreadCountLabel: CHAT_PANEL_LABELS.unread,
  draft: undefined,
  defaultDraft: "",
  status: "idle",
  suggestionsLabel: CHAT_PANEL_LABELS.suggestions,
  logLabel: CHAT_PANEL_LABELS.log,
  disabled: false,
  as: "section",
});
const emit = defineEmits<{
  "update:conversationId": [id: string];
  conversationChange: [id: string];
  "update:draft": [draft: string];
  draftChange: [draft: string];
  messageSend: [text: string];
  stop: [];
}>();
const slots = defineSlots<
  BlockSlots<{
    "list-actions"?: () => unknown;
    "list-header"?: () => unknown;
    "empty-conversations"?: () => unknown;
    "thread-actions"?: () => unknown;
    "empty-messages"?: () => unknown;
    "composer-tools"?: () => unknown;
    aside?: () => unknown;
    "message-content"?: (scope: { message: ChatMessageData }) => unknown;
    "message-actions"?: (scope: { message: ChatMessageData }) => unknown;
  }>
>();
useBlockSlots([
  "list-actions",
  "list-header",
  "empty-conversations",
  "thread-actions",
  "empty-messages",
  "composer-tools",
  "aside",
  "message-content",
  "message-actions",
]);
const attrs = useAttrs();
const titleId = useId();

const split = computed(() => props.layout === "split");

// The open conversation, held here unless the caller holds it.
const ownId = ref(props.defaultConversationId);
const openId = computed(() =>
  split.value
    ? chatConversation(
        props.conversations,
        props.conversationId !== undefined ? props.conversationId : ownId.value,
      )
    : null,
);
const open = computed(() => props.conversations.find((c) => c.id === openId.value));

// Which pane shows on the narrow step.
const showing = ref<BlockChatView | null>(null);
const view = computed(() => chatView(props.layout, openId.value, showing.value));

// The draft, held here unless the caller holds it.
const ownDraft = ref(props.defaultDraft);
const text = computed(() => props.draft ?? ownDraft.value);
function changeDraft(next: string) {
  if (props.draft === undefined) ownDraft.value = next;
  emit("update:draft", next);
  emit("draftChange", next);
}

// Focus follows the narrow step's turns: into the thread's heading after a
// conversation is chosen (only while the list is hidden, so the wide step
// keeps focus in the list), and back to that conversation after Back.
const thread = ref<HTMLElement | null>(null);
let toThread = false;
let toList: string | null = null;
watch(
  [view, openId],
  () => {
    const root = thread.value?.parentElement;
    if (toThread) {
      toThread = false;
      const list = root?.querySelector<HTMLElement>(".block-chat-panel__list");
      const win = list?.ownerDocument.defaultView;
      if (list && win && win.getComputedStyle(list).display === "none") {
        thread.value?.querySelector<HTMLElement>(".block-chat-panel__thread-title")?.focus();
      }
    }
    if (toList != null) {
      const id = toList;
      toList = null;
      [...(root?.querySelectorAll<HTMLElement>("[data-conversation-id]") ?? [])]
        .find((el) => el.dataset.conversationId === id)
        ?.querySelector<HTMLElement>(".block-chat-panel__conversation-button")
        ?.focus();
    }
  },
  { flush: "post" },
);

function choose(id: string) {
  if (id !== openId.value) {
    if (props.conversationId === undefined) ownId.value = id;
    emit("update:conversationId", id);
    emit("conversationChange", id);
  }
  toThread = true;
  showing.value = "thread";
}
function back() {
  toList = openId.value;
  showing.value = "list";
}

const busy = computed(() => chatBusy(props.status));
const below = computed(() => blockHeadingLevelBelow(props.headingLevel));
const threadHeading = computed(
  () => props.threadTitle ?? (split.value ? (open.value?.title ?? props.title) : props.title),
);

const host = computed(() =>
  hostAttrs(
    attrs,
    blockChatPanelStyles({ layout: props.layout, aside: split.value && !!slots.aside }),
    {
      ...(namedByCaller(attrs) ? {} : { "aria-labelledby": titleId }),
      "data-view": view.value,
    },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <template v-if="split">
      <BlockHost :id="titleId" :tag="`h${headingLevel}`" class="block-chat-panel__title">{{
        title
      }}</BlockHost>
      <div class="block-chat-panel__list">
        <div
          v-if="listTitle != null || slots['list-actions']"
          class="block-chat-panel__list-header"
        >
          <BlockHost
            v-if="listTitle != null"
            :tag="`h${below}`"
            class="block-chat-panel__list-title text-strong-body-large"
            >{{ listTitle }}</BlockHost
          >
          <div v-if="slots['list-actions']" class="block-chat-panel__list-actions">
            <slot name="list-actions" />
          </div>
        </div>
        <div v-if="slots['list-header']" class="block-chat-panel__list-tools">
          <slot name="list-header" />
        </div>
        <ul v-if="conversations.length > 0" class="block-chat-panel__conversations">
          <ChatPanelConversation
            v-for="conversation in conversations"
            :key="conversation.id"
            :conversation="conversation"
            :current="conversation.id === openId"
            :unread-count-label="unreadCountLabel"
            @open="choose(conversation.id)"
          />
        </ul>
        <div v-else-if="slots['empty-conversations']" class="block-chat-panel__no-conversations">
          <slot name="empty-conversations" />
        </div>
      </div>
    </template>
    <div ref="thread" class="block-chat-panel__thread">
      <div class="block-chat-panel__thread-header">
        <Button
          v-if="split"
          intent="ghost"
          size="sm"
          :icon="glyph('chevron-left')"
          :aria-label="backLabel"
          class="block-chat-panel__back"
          @click="back"
        />
        <div class="block-chat-panel__thread-heading">
          <BlockHost
            v-if="split"
            :tag="`h${below}`"
            class="block-chat-panel__thread-title text-strong-body-large"
            tabindex="-1"
            >{{ threadHeading }}</BlockHost
          >
          <BlockHost
            v-else
            :tag="`h${headingLevel}`"
            class="block-chat-panel__thread-title text-strong-body-large"
            ><span :id="titleId">{{ threadHeading }}</span></BlockHost
          >
          <p
            v-if="threadDescription != null"
            class="block-chat-panel__thread-description text-default-body-small"
          >
            {{ threadDescription }}
          </p>
        </div>
        <div v-if="slots['thread-actions']" class="block-chat-panel__thread-actions">
          <slot name="thread-actions" />
        </div>
      </div>
      <MessageScroller
        class="block-chat-panel__log"
        :label="chatLogLabel(logLabel, threadHeading)"
        :streaming="status === 'streaming'"
      >
        <div
          v-if="messages.length === 0 && slots['empty-messages']"
          class="block-chat-panel__no-messages"
        >
          <slot name="empty-messages" />
        </div>
        <ChatPanelMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :content="slots['message-content']"
          :actions="slots['message-actions']"
        />
        <Marker v-if="typing != null" align="start" pending class="block-chat-panel__typing">{{
          typing.label
        }}</Marker>
      </MessageScroller>
      <div class="block-chat-panel__composer">
        <div
          v-if="suggestions != null && suggestions.length > 0"
          class="block-chat-panel__suggestions"
          role="group"
          :aria-label="suggestionsLabel"
        >
          <Button
            v-for="suggestion in suggestions"
            :key="suggestion.id"
            intent="secondary"
            size="sm"
            class="block-chat-panel__suggestion"
            :disabled="disabled || busy"
            @click="emit('messageSend', chatSuggestionText(suggestion))"
            >{{ suggestion.label }}</Button
          >
        </div>
        <PromptInput
          class="block-chat-panel__prompt"
          :label="composer.label"
          :placeholder="composer.placeholder"
          :submit-label="composer.submitLabel"
          :stop-label="composer.stopLabel"
          :status="chatPromptStatus(status)"
          :disabled="disabled"
          :model-value="text"
          @update:model-value="changeDraft"
          @submit="emit('messageSend', $event)"
          @stop="emit('stop')"
        >
          <template v-if="slots['composer-tools']" #tools><slot name="composer-tools" /></template>
        </PromptInput>
        <p
          v-if="disabled && disabledNote != null"
          class="block-chat-panel__note text-default-body-small"
        >
          {{ disabledNote }}
        </p>
        <p class="block-chat-panel__error text-default-body-small" role="alert">
          {{ status === "error" ? errorMessage : undefined }}
        </p>
      </div>
    </div>
    <div v-if="split && slots.aside" class="block-chat-panel__aside"><slot name="aside" /></div>
  </BlockHost>
</template>
