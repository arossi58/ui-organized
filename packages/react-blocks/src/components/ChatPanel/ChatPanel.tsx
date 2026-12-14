import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import {
  Avatar,
  Bubble,
  Button,
  Marker,
  Message,
  MessageScroller,
  PromptInput,
  Tag,
  internalGlyph as glyph,
} from "@ui-organized/react";
import {
  CHAT_PANEL_LABELS,
  chatLogLabel,
  blockChatPanelStyles,
  blockHeadingLevelBelow,
  chatBubbleVariant,
  chatBusy,
  chatConversation,
  chatMessageSide,
  chatPromptStatus,
  chatSuggestionText,
  chatView,
  conversationUnreadLabel,
  cx,
  type BlockChatView,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import type { ChatPanelConversation, ChatPanelMessage, ChatPanelProps } from "./ChatPanel.types.js";

/**
 * A conversation list beside a message thread with a composer: an inbox, a
 * support chat, an AI assistant.
 *
 * The block holds no messages. Opening a conversation is reported through
 * `onConversationChange`, sending through `onMessageSend`; the caller adds
 * the message and sets `status` while a reply is on its way. The thread is
 * the library MessageScroller (a log named by the thread's title, which
 * follows new messages while the reader is at the end), the composer the
 * library PromptInput (Enter sends, Shift+Enter breaks a line).
 *
 * Below 45rem of its own width a `split` panel shows the list or the thread,
 * never both: opening a conversation shows the thread and moves focus to its
 * heading, and Back returns to the list and to that conversation.
 */
export const ChatPanel = forwardRef<HTMLElement, ChatPanelProps>(function ChatPanel(
  {
    layout = "split",
    title,
    headingLevel = 2,
    conversations = [],
    conversationId,
    defaultConversationId,
    onConversationChange,
    listTitle,
    listActions,
    listHeader,
    noConversations,
    unreadLabel = CHAT_PANEL_LABELS.unread,
    threadTitle,
    threadDescription,
    threadActions,
    messages,
    messageContent,
    messageActions,
    noMessages,
    typing,
    composer,
    draft,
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
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const split = layout === "split";
  const root = useRef<HTMLElement | null>(null);
  const setRoot = (el: HTMLElement | null) => {
    root.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref != null) ref.current = el;
  };

  // The open conversation, held here unless the caller holds it.
  const [ownId, setOwnId] = useState(defaultConversationId);
  const openId = split
    ? chatConversation(conversations, conversationId !== undefined ? conversationId : ownId)
    : null;
  const open = conversations.find((conversation) => conversation.id === openId);

  // Which pane shows on the narrow step.
  const [showing, setShowing] = useState<BlockChatView | null>(null);
  const view = chatView(layout, openId, showing);

  // The draft, held here unless the caller holds it.
  const [ownDraft, setOwnDraft] = useState(defaultDraft);
  const text = draft ?? ownDraft;
  const changeDraft = (next: string) => {
    if (draft === undefined) setOwnDraft(next);
    onDraftChange?.(next);
  };

  // Focus follows the narrow step's turns: into the thread's heading after a
  // conversation is chosen (only while the list is hidden, so the wide step
  // keeps focus in the list), and back to that conversation after Back.
  const heading = useRef<HTMLHeadingElement>(null);
  const toThread = useRef(false);
  const toList = useRef<string | null>(null);
  useEffect(() => {
    if (toThread.current) {
      toThread.current = false;
      const list = root.current?.querySelector<HTMLElement>(".block-chat-panel__list");
      const view = list?.ownerDocument.defaultView;
      if (list && view && view.getComputedStyle(list).display === "none") heading.current?.focus();
    }
    if (toList.current != null) {
      const id = toList.current;
      toList.current = null;
      root.current
        ?.querySelector<HTMLElement>(
          `[data-conversation-id="${CSS.escape(id)}"] .block-chat-panel__conversation-button`,
        )
        ?.focus();
    }
  }, [view, openId]);

  const choose = (id: string) => {
    if (id !== openId) {
      if (conversationId === undefined) setOwnId(id);
      onConversationChange?.(id);
    }
    toThread.current = true;
    setShowing("thread");
  };
  const back = () => {
    toList.current = openId;
    setShowing("list");
  };

  const busy = chatBusy(status);
  const below = blockHeadingLevelBelow(headingLevel);
  const threadHeading = threadTitle ?? (split ? (open?.title ?? title) : title);

  const thread = (
    <div className="block-chat-panel__thread">
      <div className="block-chat-panel__thread-header">
        {split && (
          <Button
            intent="ghost"
            size="sm"
            icon={glyph("chevron-left")}
            aria-label={backLabel}
            className="block-chat-panel__back"
            onClick={back}
          />
        )}
        <div className="block-chat-panel__thread-heading">
          {createElement(
            `h${split ? below : headingLevel}`,
            {
              ref: heading,
              className: "block-chat-panel__thread-title text-strong-body-large",
              tabIndex: split ? -1 : undefined,
            },
            split ? threadHeading : <span id={titleId}>{threadHeading}</span>,
          )}
          {threadDescription != null && (
            <p className="block-chat-panel__thread-description text-default-body-small">
              {threadDescription}
            </p>
          )}
        </div>
        {threadActions != null && (
          <div className="block-chat-panel__thread-actions">{threadActions}</div>
        )}
      </div>
      <MessageScroller
        className="block-chat-panel__log"
        label={chatLogLabel(logLabel, threadHeading)}
        streaming={status === "streaming"}
      >
        {messages.length === 0 && noMessages != null && (
          <div className="block-chat-panel__no-messages">{noMessages}</div>
        )}
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            content={messageContent?.(message)}
            actions={messageActions?.(message)}
          />
        ))}
        {typing != null && (
          <Marker align="start" pending className="block-chat-panel__typing">
            {typing.label}
          </Marker>
        )}
      </MessageScroller>
      <div className="block-chat-panel__composer">
        {suggestions != null && suggestions.length > 0 && (
          <div className="block-chat-panel__suggestions" role="group" aria-label={suggestionsLabel}>
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion.id}
                intent="secondary"
                size="sm"
                className="block-chat-panel__suggestion"
                disabled={disabled || busy}
                onClick={() => onMessageSend?.(chatSuggestionText(suggestion))}
              >
                {suggestion.label}
              </Button>
            ))}
          </div>
        )}
        <PromptInput
          className="block-chat-panel__prompt"
          label={composer.label}
          placeholder={composer.placeholder}
          submitLabel={composer.sendLabel}
          stopLabel={composer.stopLabel}
          status={chatPromptStatus(status)}
          disabled={disabled}
          tools={composerTools}
          value={text}
          onValueChange={changeDraft}
          onSubmit={(value) => onMessageSend?.(value)}
          onStop={onStop}
        />
        {disabled && disabledNote != null && (
          <p className="block-chat-panel__note text-default-body-small">{disabledNote}</p>
        )}
        <p className="block-chat-panel__error text-default-body-small" role="alert">
          {status === "error" ? errorMessage : undefined}
        </p>
      </div>
    </div>
  );

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockChatPanelStyles({ layout, aside: split && aside != null }), className),
      "data-view": view,
      ref: setRoot as Ref<never>,
    },
    split ? (
      <>
        {createElement(
          `h${headingLevel}`,
          { id: titleId, className: "block-chat-panel__title" },
          title,
        )}
        <div className="block-chat-panel__list">
          {(listTitle != null || listActions != null) && (
            <div className="block-chat-panel__list-header">
              {listTitle != null &&
                createElement(
                  `h${below}`,
                  { className: "block-chat-panel__list-title text-strong-body-large" },
                  listTitle,
                )}
              {listActions != null && (
                <div className="block-chat-panel__list-actions">{listActions}</div>
              )}
            </div>
          )}
          {listHeader != null && <div className="block-chat-panel__list-tools">{listHeader}</div>}
          {conversations.length > 0 ? (
            <ul className="block-chat-panel__conversations">
              {conversations.map((conversation) => (
                <Conversation
                  key={conversation.id}
                  conversation={conversation}
                  current={conversation.id === openId}
                  unreadLabel={unreadLabel}
                  onOpen={() => choose(conversation.id)}
                />
              ))}
            </ul>
          ) : (
            noConversations != null && (
              <div className="block-chat-panel__no-conversations">{noConversations}</div>
            )
          )}
        </div>
        {thread}
        {aside != null && <div className="block-chat-panel__aside">{aside}</div>}
      </>
    ) : (
      thread
    ),
  );
});

/** One conversation: its avatar, its title (the button), the time, the preview, its badge and unread count. */
function Conversation({
  conversation,
  current,
  unreadLabel,
  onOpen,
}: {
  conversation: ChatPanelConversation;
  current: boolean;
  unreadLabel: string;
  onOpen: () => void;
}) {
  const unread = conversationUnreadLabel(unreadLabel, conversation.unread);
  return (
    <li
      className={cx(
        "block-chat-panel__conversation",
        current && "block-chat-panel__conversation--current",
        unread !== "" && "block-chat-panel__conversation--unread",
      )}
      data-conversation-id={conversation.id}
    >
      {conversation.person != null && (
        <div className="block-chat-panel__conversation-media">
          <Avatar
            size="sm"
            name={conversation.person.name}
            src={conversation.person.avatar}
            alt=""
            aria-hidden="true"
          />
        </div>
      )}
      <div className="block-chat-panel__conversation-main">
        <div className="block-chat-panel__conversation-top">
          <button
            type="button"
            className="block-chat-panel__conversation-button text-emphasis-body-medium"
            aria-current={current ? "true" : undefined}
            onClick={onOpen}
          >
            {conversation.title}
          </button>
          {conversation.date != null && (
            <time
              className="block-chat-panel__conversation-date text-default-body-small"
              dateTime={conversation.dateTime}
            >
              {conversation.date}
            </time>
          )}
        </div>
        {conversation.preview != null && (
          <p className="block-chat-panel__conversation-preview text-default-body-small">
            {conversation.preview}
          </p>
        )}
      </div>
      {(conversation.badge != null || unread !== "") && (
        <div className="block-chat-panel__conversation-end">
          {conversation.badge != null && (
            <Tag variant={conversation.badgeTone ?? "neutral"} appearance="subtle" size="sm">
              {conversation.badge}
            </Tag>
          )}
          {unread !== "" && (
            <Tag variant="brand" appearance="solid" size="sm" className="block-chat-panel__unread">
              <span aria-hidden="true">{conversation.unread}</span>
              <span className="block-chat-panel__sr">{unread}</span>
            </Tag>
          )}
        </div>
      )}
    </li>
  );
}

/** One message: a note across the thread, or a Message with a bubble (or the caller's content), its time and actions. */
function ChatMessage({
  message,
  content,
  actions,
}: {
  message: ChatPanelMessage;
  content: ReactNode;
  actions: ReactNode;
}) {
  const side = chatMessageSide(message);
  if (side === "note") {
    return (
      <Marker className="block-chat-panel__system" data-message-id={message.id}>
        {message.text}
      </Marker>
    );
  }
  const author = side === "start" ? message.author : undefined;
  const hasActions = actions != null && actions !== false;
  return (
    <Message
      align={side}
      className="block-chat-panel__message"
      data-message-id={message.id}
      avatar={
        author != null ? (
          <Avatar size="sm" name={author.name} src={author.avatar} alt="" aria-hidden="true" />
        ) : undefined
      }
      header={author?.name}
      footer={
        message.date != null || hasActions ? (
          <>
            {message.date != null && (
              <time className="block-chat-panel__message-date" dateTime={message.dateTime}>
                {message.date}
              </time>
            )}
            {hasActions && <div className="block-chat-panel__message-actions">{actions}</div>}
          </>
        ) : undefined
      }
    >
      {content != null && content !== false ? (
        content
      ) : (
        <Bubble variant={chatBubbleVariant(message)}>{message.text}</Bubble>
      )}
      {message.error != null && (
        <p className="block-chat-panel__message-error text-default-body-small">{message.error}</p>
      )}
    </Message>
  );
}
