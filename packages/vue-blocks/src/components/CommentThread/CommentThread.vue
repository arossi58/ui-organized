<!--
  Comments with one level of replies, and a composer. Slots: `empty` (in place
  of the list when there are no comments) and `signed-out` (in place of the
  composer, which also hides the Reply buttons).

  The block holds no comments. A send emits `commentSubmit` with the trimmed
  text and the comment it replies to; the composer keeps its own draft until
  the send is done (`status` back to `idle`) and keeps it on `error`. Reply
  opens a composer under its comment and moves focus into it; Cancel or Escape
  closes it and puts focus back on Reply. After a delete (`commentDelete`),
  focus moves to the next comment's first button (`nextCommentFocus`). A body
  is plain text with its line breaks kept, never markup. React's CommentThread
  renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from "vue";
import {
  COMMENT_THREAD_LABELS,
  blockCommentThreadStyles,
  canSubmitComment,
  commentComposerOutcome,
  commentFocusFallback,
  commentNameLabel,
  commentSubmission,
  formatRemaining,
  nextCommentFocus,
  type BlockCommentSubmission,
} from "@ui-organized/blocks-core";
import { useFocusFallback } from "../../internal/focus.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import { BlockHost } from "../../internal/BlockHost.js";
import CommentThreadComposer from "./CommentThreadComposer.vue";
import CommentThreadItem from "./CommentThreadItem.vue";
import type { CommentThreadComment, CommentThreadProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

/** A composer: the new comment's (`null`) or a reply's to the comment with this id. */
type Target = string | null;

/** What a comment's first focusable control is, to land on after a delete. */
const ACTION = ".block-comment-thread__actions button:not([disabled])";

defineOptions({ inheritAttrs: false });
useBlockSlots(["empty", "signed-out"]);
const props = withDefaults(defineProps<CommentThreadProps>(), {
  headingLevel: 2,
  allowReplies: true,
  deleteItemLabel: COMMENT_THREAD_LABELS.deleteItem,
  status: "idle",
  remainingLabel: COMMENT_THREAD_LABELS.remaining,
  repliesLabel: COMMENT_THREAD_LABELS.replies,
  as: "section",
});
const emit = defineEmits<{
  commentSubmit: [submission: BlockCommentSubmission];
  commentDelete: [id: string];
}>();
const slots = defineSlots<{ empty?: () => unknown; "signed-out"?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const header = ref<HTMLElement | null>(null);
const root = () => header.value?.parentElement ?? null;
// A send clears the thread's composer, and its Post then disables itself with
// focus still on it: focus goes to the composer's field.
useFocusFallback(commentFocusFallback);
const replyComposerWords = computed(() => props.replyComposer ?? props.composer);

const canWrite = computed(() => !slots["signed-out"]);
const replies = computed(() => props.allowReplies && canWrite.value && props.replyLabel != null);

const draft = ref("");
const replyTo = ref<string | null>(null);
const replyDraft = ref("");
// The composer that sent last, until its send is done; and the one that failed.
const sent = ref<{ target: Target } | null>(null);
const failed = ref<{ target: Target } | null>(null);

type ComposerRef = { focus: () => void } | null;
// A function ref: a `ref` inside `v-for` would collect an array.
let replyField: ComposerRef = null;
const setReplyField = (el: unknown) => {
  replyField = el as ComposerRef;
};
const rootField = ref<InstanceType<typeof CommentThreadComposer> | null>(null);
// Focus moves into a reply composer once it is drawn, and back to its Reply when it closes.
let focusReply = false;
let returnTo: string | null = null;

/** A comment's own row (its `li`), found by its id without building a selector from it. */
const row = (id: string) =>
  [...(root()?.querySelectorAll<HTMLElement>("[data-comment-id]") ?? [])].find(
    (el) => el.dataset.commentId === id,
  );
const replyButton = (id: string) =>
  row(id)?.querySelector<HTMLElement>(
    ":scope > .block-comment-thread__item .block-comment-thread__reply",
  );

watch(
  replyTo,
  (open) => {
    if (focusReply && open != null) {
      focusReply = false;
      replyField?.focus();
    }
    if (open == null && returnTo != null) {
      const id = returnTo;
      returnTo = null;
      replyButton(id)?.focus();
    }
  },
  { flush: "post" },
);

function closeReply() {
  if (replyTo.value == null) return;
  returnTo = replyTo.value;
  replyTo.value = null;
  replyDraft.value = "";
}
function openReply(id: string) {
  if (replyTo.value === id) return closeReply();
  focusReply = true;
  replyTo.value = id;
  replyDraft.value = "";
}

// A send is done when `status` comes back to `idle`, and failed on `error`.
watch([() => props.status, sent], () => {
  const last = sent.value;
  if (last == null) return;
  const outcome = commentComposerOutcome(props.status);
  if (outcome === "wait") return;
  sent.value = null;
  if (outcome === "keep") {
    failed.value = last;
    return;
  }
  failed.value = null;
  if (last.target == null) draft.value = "";
  else if (last.target === replyTo.value) closeReply();
});

function submit(target: Target) {
  const text = target == null ? draft.value : replyDraft.value;
  const submission = commentSubmission(text, target);
  if (submission == null || !canSubmitComment(text, props.status)) return;
  sent.value = { target };
  emit("commentSubmit", submission);
}

/** Whether a comment, or a reply, is still in the thread. */
const present = (comments: readonly CommentThreadComment[], id: string) =>
  comments.some(
    (comment) => comment.id === id || (comment.replies ?? []).some((reply) => reply.id === id),
  );

// Where focus goes once a deleted comment has left `comments`: decided when
// the button is pressed, while its neighbours are still known.
let pending: { removed: string; next: string | null; parent: string | null } | null = null;
watch(
  () => props.comments,
  (comments) => {
    const move = pending;
    if (move == null || present(comments, move.removed)) return;
    pending = null;
    if (replyTo.value === move.removed) replyTo.value = null;
    // The neighbour's first action; a reply with none (not yours to delete)
    // hands it to the comment it answers; else the composer.
    const action = (id: string | null) =>
      id == null
        ? null
        : row(id)?.querySelector<HTMLElement>(`:scope > .block-comment-thread__item ${ACTION}`);
    const to = action(move.next) ?? action(move.parent);
    if (to) to.focus();
    else rootField.value?.focus();
  },
  { flush: "post" },
);

function remove(id: string) {
  const parent = props.comments.find((c) => c.replies?.some((r) => r.id === id))?.id ?? null;
  pending = { removed: id, next: nextCommentFocus(props.comments, id), parent };
  emit("commentDelete", id);
}

function composerState(target: Target) {
  const text = target == null ? draft.value : replyDraft.value;
  // On the composer whose send failed; with no send of its own to blame (the
  // page mounted in error), on the thread's own composer.
  const error =
    props.status === "error" &&
    (failed.value != null ? failed.value.target === target : sent.value == null && target == null);
  return {
    text,
    sending: props.status === "submitting" && sent.value?.target === target,
    error: error ? (props.errorMessage ?? true) : undefined,
    remaining:
      props.maxLength != null ? formatRemaining(props.remainingLabel, text, props.maxLength) : null,
  } as const;
}

function deleteName(comment: CommentThreadComment) {
  return comment.deletable && props.deleteLabel != null
    ? commentNameLabel(props.deleteItemLabel, comment.author.name)
    : undefined;
}

const host = computed(() =>
  hostAttrs(
    attrs,
    blockCommentThreadStyles(),
    namedByCaller(attrs) ? {} : { "aria-labelledby": titleId },
  ),
);
</script>

<template>
  <BlockHost :tag="as" v-bind="host">
    <div ref="header" class="block-comment-thread__header">
      <BlockHost
        :tag="`h${headingLevel}`"
        class="block-comment-thread__title text-strong-heading-small"
        ><span :id="titleId">{{ title }}</span></BlockHost
      >
      <p v-if="countLabel != null" class="block-comment-thread__count text-default-body-medium">
        {{ countLabel }}
      </p>
    </div>
    <ol v-if="comments.length > 0" class="block-comment-thread__list">
      <li
        v-for="comment in comments"
        :key="comment.id"
        class="block-comment-thread__comment"
        :data-comment-id="comment.id"
      >
        <CommentThreadItem
          :comment="comment"
          :reply-label="replies ? replyLabel : undefined"
          :reply-open="replyTo === comment.id"
          :delete-label="deleteName(comment)"
          :delete-text="deleteLabel"
          @reply="openReply(comment.id)"
          @remove="remove(comment.id)"
        />
        <CommentThreadComposer
          v-if="replyTo === comment.id"
          :key="`reply-${comment.id}`"
          :ref="setReplyField"
          reply
          :words="replyComposerWords"
          v-bind="composerState(comment.id)"
          :max-length="maxLength"
          :status="status"
          cancellable
          @update:text="replyDraft = $event"
          @submit="submit(comment.id)"
          @cancel="closeReply"
        />
        <ul
          v-if="comment.replies != null && comment.replies.length > 0"
          class="block-comment-thread__replies"
          :aria-label="commentNameLabel(repliesLabel, comment.author.name)"
        >
          <li
            v-for="reply in comment.replies"
            :key="reply.id"
            class="block-comment-thread__comment block-comment-thread__comment--reply"
            :data-comment-id="reply.id"
          >
            <CommentThreadItem
              :comment="reply"
              :reply-open="replyTo === reply.id"
              :delete-label="deleteName(reply)"
              :delete-text="deleteLabel"
              @remove="remove(reply.id)"
            />
          </li>
        </ul>
      </li>
    </ol>
    <div v-else-if="slots.empty" class="block-comment-thread__empty"><slot name="empty" /></div>
    <CommentThreadComposer
      v-if="canWrite"
      ref="rootField"
      :reply="false"
      :words="composer"
      :user="currentUser"
      v-bind="composerState(null)"
      :max-length="maxLength"
      :status="status"
      :cancellable="false"
      @update:text="draft = $event"
      @submit="submit(null)"
    />
    <div v-else class="block-comment-thread__signed-out"><slot name="signed-out" /></div>
  </BlockHost>
</template>
