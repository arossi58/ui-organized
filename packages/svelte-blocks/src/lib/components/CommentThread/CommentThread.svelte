<!--
  Comments with one level of replies, and a composer.

  The block holds no comments. A send hands the caller the trimmed text and
  the comment it replies to; the composer keeps its own draft until the send
  is done (`status` back to `idle`) and keeps it on `error`. Reply opens a
  composer under its comment and moves focus into it; Cancel or Escape closes
  it and puts focus back on Reply. After a delete, focus moves to the next
  comment's first button (`nextCommentFocus`). A body is plain text with its
  line breaks kept, never markup. React's CommentThread renders the same
  markup.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { Button, Tag, TextArea } from "@ui-organized/svelte";
  import {
    COMMENT_COMPOSER_ROWS,
    COMMENT_THREAD_LABELS,
    blockCommentThreadStyles,
    blockFocusFallback,
    canSubmitComment,
    commentComposerOutcome,
    commentFocusFallback,
    commentNameLabel,
    commentSubmission,
    cx,
    formatRemaining,
    isCommentSubmitKey,
    nextCommentFocus,
    type BlockPersonData,
  } from "@ui-organized/blocks-core";
  import PersonAvatar from "../../internal/PersonAvatar.svelte";
  import type {
    CommentThreadComment,
    CommentThreadComposer,
    CommentThreadProps,
  } from "../../types.js";

  /** A composer: the new comment's (`null`) or a reply's to the comment with this id. */
  type Target = string | null;

  /** What a comment's first focusable control is, to land on after a delete. */
  const ACTION = ".block-comment-thread__actions button:not([disabled])";

  let {
    title,
    headingLevel = 2,
    countLabel,
    comments,
    onCommentSubmit,
    composer,
    replyComposer,
    allowReplies = true,
    replyLabel,
    deleteLabel,
    onCommentDelete,
    deleteItemLabel = COMMENT_THREAD_LABELS.deleteItem,
    currentUser,
    status = "idle",
    errorMessage,
    maxLength,
    remainingLabel = COMMENT_THREAD_LABELS.remaining,
    empty,
    signedOut,
    repliesLabel = COMMENT_THREAD_LABELS.replies,
    as = "section",
    class: className,
    ...rest
  }: CommentThreadProps = $props();

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  let root: HTMLElement | undefined = $state();
  // A send clears the thread's composer, and its Post then disables itself
  // with focus still on it: focus goes to the composer's field.
  $effect(() => {
    if (root) return blockFocusFallback(root, commentFocusFallback);
  });

  const canWrite = $derived(signedOut == null);
  const replies = $derived(allowReplies && canWrite && replyLabel != null);

  let draft = $state("");
  let replyTo = $state<string | null>(null);
  let replyDraft = $state("");
  // The composer that sent last, until its send is done; and the one that failed.
  let sent = $state<{ target: Target } | null>(null);
  let failed = $state<{ target: Target } | null>(null);

  const escape = (id: string) => CSS.escape(id);
  const field = (reply: boolean) =>
    root?.querySelector<HTMLElement>(
      reply
        ? ".block-comment-thread__composer--reply textarea"
        : ".block-comment-thread__composer:not(.block-comment-thread__composer--reply) textarea",
    );
  const replyButton = (id: string) =>
    root?.querySelector<HTMLElement>(
      `[data-comment-id="${escape(id)}"] > .block-comment-thread__item .block-comment-thread__reply`,
    );

  // Focus moves into a reply composer once it is drawn, and back to its Reply when it closes.
  let focusReply = false;
  let returnTo: string | null = null;
  $effect(() => {
    const open = replyTo;
    if (focusReply && open != null) {
      focusReply = false;
      field(true)?.focus();
    }
    if (open == null && returnTo != null) {
      const id = returnTo;
      returnTo = null;
      replyButton(id)?.focus();
    }
  });

  function openReply(id: string) {
    if (replyTo === id) return closeReply();
    focusReply = true;
    replyTo = id;
    replyDraft = "";
  }
  function closeReply() {
    if (replyTo == null) return;
    returnTo = replyTo;
    replyTo = null;
    replyDraft = "";
  }

  // A send is done when `status` comes back to `idle`, and failed on `error`.
  $effect(() => {
    const now = status;
    const last = sent;
    if (last == null) return;
    const outcome = commentComposerOutcome(now);
    if (outcome === "wait") return;
    untrack(() => {
      sent = null;
      if (outcome === "keep") {
        failed = last;
        return;
      }
      failed = null;
      if (last.target == null) draft = "";
      else if (last.target === replyTo) closeReply();
    });
  });

  function submit(target: Target) {
    const text = target == null ? draft : replyDraft;
    const submission = commentSubmission(text, target);
    if (submission == null || !canSubmitComment(text, status)) return;
    sent = { target };
    onCommentSubmit?.(submission);
  }

  /** Whether a comment, or a reply, is still in the thread. */
  const present = (list: readonly CommentThreadComment[], id: string) =>
    list.some(
      (comment) => comment.id === id || (comment.replies ?? []).some((reply) => reply.id === id),
    );

  // Where focus goes once a deleted comment has left `comments`: decided when
  // the button is pressed, while its neighbours are still known.
  let pending: { removed: string; next: string | null; parent: string | null } | null = null;
  $effect(() => {
    const now = comments;
    const move = pending;
    if (move == null || present(now, move.removed)) return;
    pending = null;
    untrack(() => {
      if (replyTo === move.removed) replyTo = null;
    });
    // The neighbour's first action; a reply with none (not yours to delete)
    // hands it to the comment it answers; else the composer.
    const action = (id: string | null) =>
      id == null
        ? null
        : root?.querySelector<HTMLElement>(
            `[data-comment-id="${escape(id)}"] > .block-comment-thread__item ${ACTION}`,
          );
    (action(move.next) ?? action(move.parent) ?? field(false))?.focus();
  });

  function remove(id: string) {
    const parent = comments.find((c) => c.replies?.some((r) => r.id === id))?.id ?? null;
    pending = { removed: id, next: nextCommentFocus(comments, id), parent };
    onCommentDelete?.(id);
  }

  function keys(event: KeyboardEvent, target: Target) {
    if (isCommentSubmitKey(event)) {
      event.preventDefault();
      submit(target);
    } else if (event.key === "Escape" && target != null) {
      event.preventDefault();
      closeReply();
    }
  }
</script>

<!-- One comment: its author's avatar, name, badge and time, its text, and its buttons. -->
{#snippet item(comment: CommentThreadComment, isReply: boolean)}
  {@const reply = !isReply && replies ? replyLabel : undefined}
  {@const removeLabel =
    comment.deletable && deleteLabel != null
      ? commentNameLabel(deleteItemLabel, comment.author.name)
      : undefined}
  <div class="block-comment-thread__item">
    <div class="block-comment-thread__avatar">
      <PersonAvatar person={comment.author} />
    </div>
    <div class="block-comment-thread__main">
      <div class="block-comment-thread__meta">
        <span class="block-comment-thread__author text-emphasis-body-small">
          {comment.author.name}
        </span>
        {#if comment.badge != null}
          <Tag variant="brand" appearance="subtle" size="sm" class="block-comment-thread__badge">
            {comment.badge}
          </Tag>
        {/if}
        <time class="block-comment-thread__date text-default-body-small" datetime={comment.dateTime}>
          {comment.date}
        </time>
        {#if comment.edited != null}
          <span class="block-comment-thread__edited text-default-body-small">{comment.edited}</span>
        {/if}
      </div>
      <p class="block-comment-thread__body text-default-body-medium">{comment.body}</p>
      {#if reply != null || removeLabel != null}
        <div class="block-comment-thread__actions">
          {#if reply != null}
            <Button
              intent="ghost"
              size="sm"
              class="block-comment-thread__reply"
              aria-expanded={replyTo === comment.id}
              onclick={() => openReply(comment.id)}
            >
              {reply}
            </Button>
          {/if}
          {#if removeLabel != null}
            <Button
              intent="ghost"
              size="sm"
              class="block-comment-thread__delete"
              aria-label={removeLabel}
              onclick={() => remove(comment.id)}
            >
              {deleteLabel}
            </Button>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/snippet}

<!-- A composer: the text field, the characters left near the limit, and its buttons. -->
{#snippet composerOf(target: Target, words: CommentThreadComposer, user?: BlockPersonData)}
  {@const reply = target != null}
  {@const text = reply ? replyDraft : draft}
  {@const sending = status === "submitting" && sent?.target === target}
  {@const error =
    status === "error" &&
    (failed != null ? failed.target === target : sent == null && target == null)}
  <form
    class={cx("block-comment-thread__composer", reply && "block-comment-thread__composer--reply")}
    novalidate
    onsubmit={(event) => {
      event.preventDefault();
      submit(target);
    }}
  >
    {#if !reply && user != null}
      <div class="block-comment-thread__composer-avatar">
        <PersonAvatar person={user} />
      </div>
    {/if}
    <div class="block-comment-thread__composer-main">
      <TextArea
        class="block-comment-thread__field"
        label={words.label}
        placeholder={words.placeholder}
        rows={COMMENT_COMPOSER_ROWS}
        resize="vertical"
        maxlength={maxLength}
        bind:value={
          () => text,
          (next) => {
            if (reply) replyDraft = String(next ?? "");
            else draft = String(next ?? "");
          }
        }
        error={error ? (errorMessage ?? true) : undefined}
        onkeydown={(event: KeyboardEvent) => keys(event, target)}
      />
      <div class="block-comment-thread__composer-actions">
        {#if maxLength != null}
          <p class="block-comment-thread__remaining text-default-body-small" role="status">
            {formatRemaining(remainingLabel, text, maxLength)}
          </p>
        {/if}
        {#if reply && words.cancelLabel != null}
          <Button intent="secondary" size="sm" class="block-comment-thread__cancel" onclick={closeReply}>
            {words.cancelLabel}
          </Button>
        {/if}
        <Button
          type="submit"
          size="sm"
          class="block-comment-thread__submit"
          disabled={!canSubmitComment(text) || (status === "submitting" && !sending)}
          loading={sending}
        >
          {words.submitLabel}
        </Button>
      </div>
    </div>
  </form>
{/snippet}

<svelte:element
  this={as}
  bind:this={root}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockCommentThreadStyles(), className)}
>
  <div class="block-comment-thread__header">
    <svelte:element
      this={`h${headingLevel}`}
      class="block-comment-thread__title text-strong-heading-small"
    >
      <span id={titleId}>{title}</span>
    </svelte:element>
    {#if countLabel != null}
      <p class="block-comment-thread__count text-default-body-medium">{countLabel}</p>
    {/if}
  </div>
  {#if comments.length > 0}
    <ol class="block-comment-thread__list">
      {#each comments as comment (comment.id)}
        <li class="block-comment-thread__comment" data-comment-id={comment.id}>
          {@render item(comment, false)}
          {#if replyTo === comment.id}
            {@render composerOf(comment.id, replyComposer ?? composer)}
          {/if}
          {#if comment.replies != null && comment.replies.length > 0}
            <ul
              class="block-comment-thread__replies"
              aria-label={commentNameLabel(repliesLabel, comment.author.name)}
            >
              {#each comment.replies as answer (answer.id)}
                <li
                  class="block-comment-thread__comment block-comment-thread__comment--reply"
                  data-comment-id={answer.id}
                >
                  {@render item(answer, true)}
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ol>
  {:else if empty}
    <div class="block-comment-thread__empty">{@render empty()}</div>
  {/if}
  {#if canWrite}
    {@render composerOf(null, composer, currentUser)}
  {:else}
    <div class="block-comment-thread__signed-out">{@render signedOut?.()}</div>
  {/if}
</svelte:element>
