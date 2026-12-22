<!--
  A conversation list beside a message thread with a composer: an inbox, a
  support chat, an AI assistant.

  The block holds no messages. Opening a conversation is reported through
  `onConversationChange`, sending through `onMessageSend`; the caller adds the
  message and sets `status` while a reply is on its way. The thread is the
  library MessageScroller (a log named by the thread's title, which follows
  new messages while the reader is at the end), the composer the library
  PromptInput (Enter sends, Shift+Enter breaks a line).

  Below 45rem of its own width a `split` panel shows the list or the thread,
  never both: opening a conversation shows the thread and moves focus to its
  heading, and Back returns to the list and to that conversation. React's
  ChatPanel renders the same markup.
-->
<script lang="ts" generics="Message extends ChatPanelMessage">
  import {
    Bubble,
    Button,
    Marker,
    Message as ChatMessage,
    MessageScroller,
    PromptInput,
    Tag,
    internalGlyph as glyph,
  } from "@ui-organized/svelte";
  import {
    CHAT_PANEL_LABELS,
    blockChatPanelStyles,
    blockHeadingLevelBelow,
    chatBubbleVariant,
    chatBusy,
    chatConversation,
    chatLogLabel,
    chatMessageSide,
    chatPromptStatus,
    chatSuggestionText,
    chatView,
    conversationUnreadLabel,
    cx,
    type BlockChatView,
  } from "@ui-organized/blocks-core";
  import PersonAvatar from "../../internal/PersonAvatar.svelte";
  import UnreadCount from "../../internal/UnreadCount.svelte";
  import type { ChatPanelConversation, ChatPanelMessage, ChatPanelProps } from "../../types.js";
  import { keptValue } from "../../internal/held.svelte.js";

  let {
    layout = "split",
    title,
    headingLevel = 2,
    conversations = [],
    conversationId = $bindable(),
    defaultConversationId,
    onConversationChange,
    listTitle,
    listActions,
    listHeader,
    emptyConversations,
    unreadCountLabel = CHAT_PANEL_LABELS.unread,
    threadTitle,
    threadDescription,
    threadActions,
    messages,
    messageContent,
    messageActions,
    emptyMessages,
    typing,
    composer,
    draft = $bindable(),
    defaultDraft = "",
    onDraftChange,
    onMessageSend,
    status = "idle",
    onStop,
    errorMessage,
    suggestions,
    suggestionsLabel = CHAT_PANEL_LABELS.suggestions,
    logLabel = CHAT_PANEL_LABELS.log,
    composerTools,
    disabled = false,
    disabledNote,
    backLabel,
    aside,
    as = "section",
    class: className,
    ...rest
  }: ChatPanelProps<Message> = $props();

  // The conversation chosen and the draft typed, kept past a change to a spread caller's props.
  const keptId = keptValue(() => conversationId, (next) => (conversationId = next));
  const keptDraft = keptValue(() => draft, (next) => (draft = next));

  const titleId = $props.id();
  const named = $derived(rest["aria-label"] != null || rest["aria-labelledby"] != null);
  const split = $derived(layout === "split");
  let root: HTMLElement | undefined = $state();

  // What the panel starts with before any is given or chosen: read once, as
  // React's `useState` reads it.
  // svelte-ignore state_referenced_locally
  const initialId = defaultConversationId;
  // svelte-ignore state_referenced_locally
  const initialDraft = defaultDraft;

  const openId = $derived(
    split
      ? chatConversation(conversations, keptId.current !== undefined ? keptId.current : initialId)
      : null,
  );
  const open = $derived(conversations.find((conversation) => conversation.id === openId));

  // Which pane shows on the narrow step.
  let showing = $state<BlockChatView | null>(null);
  const view = $derived(chatView(layout, openId, showing));

  const text = $derived(keptDraft.current ?? initialDraft);
  function changeDraft(next: string) {
    keptDraft.current = next;
    onDraftChange?.(next);
  }

  // Focus follows the narrow step's turns: into the thread's heading after a
  // conversation is chosen (only while the list is hidden, so the wide step
  // keeps focus in the list), and back to that conversation after Back.
  let heading: HTMLElement | undefined = $state();
  let toThread = false;
  let toList: string | null = null;
  $effect(() => {
    void view;
    void openId;
    if (toThread) {
      toThread = false;
      const list = root?.querySelector<HTMLElement>(".block-chat-panel__list");
      const win = list?.ownerDocument.defaultView;
      if (list && win && win.getComputedStyle(list).display === "none") heading?.focus();
    }
    if (toList != null) {
      const id = toList;
      toList = null;
      root
        ?.querySelector<HTMLElement>(
          `[data-conversation-id="${CSS.escape(id)}"] .block-chat-panel__conversation-button`,
        )
        ?.focus();
    }
  });

  function choose(id: string) {
    if (id !== openId) {
      keptId.current = id;
      onConversationChange?.(id);
    }
    toThread = true;
    showing = "thread";
  }
  function back() {
    toList = openId;
    showing = "list";
  }

  const busy = $derived(chatBusy(status));
  const below = $derived(blockHeadingLevelBelow(headingLevel));
  const threadHeading = $derived(threadTitle ?? (split ? (open?.title ?? title) : title));
</script>

<!-- One conversation: its avatar, its title (the button), the time, the preview, its badge and unread count. -->
{#snippet conversation(item: ChatPanelConversation)}
  {@const current = item.id === openId}
  {@const unread = conversationUnreadLabel(unreadCountLabel, item.unread)}
  <li
    class={cx(
      "block-chat-panel__conversation",
      current && "block-chat-panel__conversation--current",
      unread !== "" && "block-chat-panel__conversation--unread",
    )}
    data-conversation-id={item.id}
  >
    {#if item.person != null}
      <div class="block-chat-panel__conversation-media">
        <PersonAvatar person={item.person} />
      </div>
    {/if}
    <div class="block-chat-panel__conversation-main">
      <div class="block-chat-panel__conversation-top">
        <button
          type="button"
          class="block-chat-panel__conversation-button text-emphasis-body-medium"
          aria-current={current ? "true" : undefined}
          onclick={() => choose(item.id)}
        >
          {item.title}
        </button>
        {#if item.date != null}
          <time
            class="block-chat-panel__conversation-date text-default-body-small"
            datetime={item.dateTime}
          >
            {item.date}
          </time>
        {/if}
      </div>
      {#if item.preview != null}
        <p class="block-chat-panel__conversation-preview text-default-body-small">
          {item.preview}
        </p>
      {/if}
    </div>
    {#if item.badge != null || unread !== ""}
      <div class="block-chat-panel__conversation-end">
        {#if item.badge != null}
          <Tag variant={item.badgeTone ?? "neutral"} appearance="subtle" size="sm">
            {item.badge}
          </Tag>
        {/if}
        {#if unread !== ""}
          <UnreadCount
            count={item.unread!}
            label={unread}
            class="block-chat-panel__unread"
            srClass="block-chat-panel__sr"
          />
        {/if}
      </div>
    {/if}
  </li>
{/snippet}

<!-- One message: a note across the thread, or a Message with a bubble (or the caller's content), its time and actions. -->
{#snippet message(item: Message, index: number)}
  {@const side = chatMessageSide(item)}
  {#if side === "note"}
    <Marker class="block-chat-panel__system" data-message-id={item.id}>{item.text}</Marker>
  {:else}
    {@const author = side === "start" ? item.author : undefined}
    {@const hasActions = messageActions != null && item.actions != null}
    {#snippet avatar()}<PersonAvatar person={author!} />{/snippet}
    {#snippet header()}{author!.name}{/snippet}
    {#snippet footer()}
      {#if item.date != null}
        <time class="block-chat-panel__message-date" datetime={item.dateTime}>{item.date}</time>
      {/if}
      {#if hasActions}
        <div class="block-chat-panel__message-actions">{@render messageActions!(item, index)}</div>
      {/if}
    {/snippet}
    <ChatMessage
      align={side}
      class="block-chat-panel__message"
      data-message-id={item.id}
      avatar={author != null ? avatar : undefined}
      header={author != null ? header : undefined}
      footer={item.date != null || hasActions ? footer : undefined}
    >
      {#if messageContent != null && item.content != null}
        {@render messageContent(item, index)}
      {:else}
        <Bubble variant={chatBubbleVariant(item)}>{item.text}</Bubble>
      {/if}
      {#if item.error != null}
        <p class="block-chat-panel__message-error text-default-body-small">{item.error}</p>
      {/if}
    </ChatMessage>
  {/if}
{/snippet}

{#snippet thread()}
  <div class="block-chat-panel__thread">
    <div class="block-chat-panel__thread-header">
      {#if split}
        <Button
          intent="ghost"
          size="sm"
          icon={glyph("chevron-left")}
          aria-label={backLabel}
          class="block-chat-panel__back"
          onclick={back}
        />
      {/if}
      <div class="block-chat-panel__thread-heading">
        {#if split}
          <svelte:element
            this={`h${below}`}
            bind:this={heading}
            class="block-chat-panel__thread-title text-strong-body-large"
            tabindex="-1"
          >
            {threadHeading}
          </svelte:element>
        {:else}
          <svelte:element
            this={`h${headingLevel}`}
            class="block-chat-panel__thread-title text-strong-body-large"
          >
            <span id={titleId}>{threadHeading}</span>
          </svelte:element>
        {/if}
        {#if threadDescription != null}
          <p class="block-chat-panel__thread-description text-default-body-small">
            {threadDescription}
          </p>
        {/if}
      </div>
      {#if threadActions}
        <div class="block-chat-panel__thread-actions">{@render threadActions()}</div>
      {/if}
    </div>
    <MessageScroller
      class="block-chat-panel__log"
      label={chatLogLabel(logLabel, threadHeading)}
      streaming={status === "streaming"}
    >
      {#if messages.length === 0 && emptyMessages}
        <div class="block-chat-panel__no-messages">{@render emptyMessages()}</div>
      {/if}
      {#each messages as item, index (item.id)}
        {@render message(item, index)}
      {/each}
      {#if typing != null}
        <Marker align="start" pending class="block-chat-panel__typing">{typing.label}</Marker>
      {/if}
    </MessageScroller>
    <div class="block-chat-panel__composer">
      {#if suggestions != null && suggestions.length > 0}
        <div class="block-chat-panel__suggestions" role="group" aria-label={suggestionsLabel}>
          {#each suggestions as suggestion (suggestion.id)}
            <Button
              intent="secondary"
              size="sm"
              class="block-chat-panel__suggestion"
              disabled={disabled || busy}
              onclick={() => onMessageSend?.(chatSuggestionText(suggestion))}
            >
              {suggestion.label}
            </Button>
          {/each}
        </div>
      {/if}
      <PromptInput
        class="block-chat-panel__prompt"
        label={composer.label}
        placeholder={composer.placeholder}
        submitLabel={composer.submitLabel}
        stopLabel={composer.stopLabel}
        status={chatPromptStatus(status)}
        {disabled}
        tools={composerTools}
        bind:value={() => text, changeDraft}
        onSubmit={(value) => onMessageSend?.(value)}
        {onStop}
      />
      {#if disabled && disabledNote != null}
        <p class="block-chat-panel__note text-default-body-small">{disabledNote}</p>
      {/if}
      <p class="block-chat-panel__error text-default-body-small" role="alert">
        {status === "error" ? errorMessage : undefined}
      </p>
    </div>
  </div>
{/snippet}

<svelte:element
  this={as}
  bind:this={root}
  aria-labelledby={named ? undefined : titleId}
  {...rest}
  class={cx(blockChatPanelStyles({ layout, aside: split && aside != null }), className)}
  data-view={view}
>
  {#if split}
    <svelte:element this={`h${headingLevel}`} id={titleId} class="block-chat-panel__title">
      {title}
    </svelte:element>
    <div class="block-chat-panel__list">
      {#if listTitle != null || listActions}
        <div class="block-chat-panel__list-header">
          {#if listTitle != null}
            <svelte:element
              this={`h${below}`}
              class="block-chat-panel__list-title text-strong-body-large"
            >
              {listTitle}
            </svelte:element>
          {/if}
          {#if listActions}
            <div class="block-chat-panel__list-actions">{@render listActions()}</div>
          {/if}
        </div>
      {/if}
      {#if listHeader}
        <div class="block-chat-panel__list-tools">{@render listHeader()}</div>
      {/if}
      {#if conversations.length > 0}
        <ul class="block-chat-panel__conversations">
          {#each conversations as item (item.id)}
            {@render conversation(item)}
          {/each}
        </ul>
      {:else if emptyConversations}
        <div class="block-chat-panel__no-conversations">{@render emptyConversations()}</div>
      {/if}
    </div>
    {@render thread()}
    {#if aside}
      <div class="block-chat-panel__aside">{@render aside()}</div>
    {/if}
  {:else}
    {@render thread()}
  {/if}
</svelte:element>
