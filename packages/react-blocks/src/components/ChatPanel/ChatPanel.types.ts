import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockChatLayout,
  BlockChatMessageData,
  BlockChatStatus,
  BlockChatSuggestionData,
  BlockConversationData,
} from "@ui-organized/blocks-core";

/** One conversation in the list. */
export type ChatPanelConversation = BlockConversationData;

/** One message in the thread. */
export type ChatPanelMessage = BlockChatMessageData;

/** A reply the reader can send with one press. */
export type ChatPanelSuggestion = BlockChatSuggestionData;

/** What the composer says: its field's name, its placeholder and its button's names. */
export interface ChatPanelComposer {
  /** The text field's accessible name, such as "Message". */
  label: string;
  /** The text field's placeholder. */
  placeholder?: string;
  /** The send button's accessible name, such as "Send message". */
  sendLabel: string;
  /** The send button's name while a reply is on its way and it stops it. Defaults to PromptInput's, "Stop". */
  stopLabel?: string;
}

export interface ChatPanelProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * A conversation list beside the thread (`split`), or the thread alone
   * (`single`). Defaults to `split`.
   */
  layout?: BlockChatLayout;
  /**
   * The panel's name, which names the section: a hidden heading in a `split`
   * panel, whose list and thread have headings of their own, and the thread's
   * heading in a `single` one unless `threadTitle` says otherwise.
   */
  title: string;
  /** The panel's heading level. The list's and thread's headings are one below it in a `split` panel. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;

  // ── The list (split only) ──────────────────────────────────────────────
  /** The conversations, newest first. */
  conversations?: ChatPanelConversation[];
  /** The open conversation, when you hold it. `null` opens none. Pair it with `onConversationChange`. */
  conversationId?: string | null;
  /** The conversation open at first, when the panel holds it. Defaults to the first. */
  defaultConversationId?: string | null;
  /** Runs with a conversation's id when the reader opens it. Load its messages from here. */
  onConversationChange?: (id: string) => void;
  /** The list's heading, such as "Inbox". A `split` panel should have one; without it the list has no heading. */
  listTitle?: string;
  /** Buttons beside the list's heading, such as New. */
  listActions?: ReactNode;
  /** Over the list, such as a search field or filters. */
  listHeader?: ReactNode;
  /** Shown in place of the list when there are no conversations. */
  noConversations?: ReactNode;
  /** A conversation's unread count in words, with `{count}` in it. Defaults to "Unread: {count}". */
  unreadLabel?: string;

  // ── The thread ─────────────────────────────────────────────────────────
  /** The thread's heading. Defaults to the open conversation's title, or the panel's `title`. */
  threadTitle?: string;
  /** A line under the thread's heading, such as who it is with. */
  threadDescription?: ReactNode;
  /** Buttons at the end of the thread's header, such as Close or Assign. */
  threadActions?: ReactNode;
  /** The open conversation's messages, oldest first. */
  messages: ChatPanelMessage[];
  /**
   * Rich content for a message, in place of its text in a bubble: Markdown, a
   * Trace, attachments. Return nothing to keep the bubble.
   */
  messageContent?: (message: ChatPanelMessage) => ReactNode;
  /** Under a message, beside its time: copy, retry, a reaction. */
  messageActions?: (message: ChatPanelMessage) => ReactNode;
  /** Shown in the thread while it has no messages. */
  noMessages?: ReactNode;
  /** The other side is writing: a row with the typing indicator and this label, said once. */
  typing?: { label: string };

  // ── The composer ───────────────────────────────────────────────────────
  /** The composer's words. */
  composer: ChatPanelComposer;
  /** The text being written, when you hold it. Pair it with `onDraftChange`. */
  draft?: string;
  /** The text to start with, when the panel holds it. */
  defaultDraft?: string;
  /** Runs on every change to the text, and with "" once it is sent. */
  onDraftChange?: (draft: string) => void;
  /** Runs with the text when the reader sends it, by Enter, the send button or a suggestion. */
  onMessageSend?: (text: string) => void;
  /**
   * Where the reply is: `idle`, `sending`, `streaming` (Send is Stop, and the
   * thread is busy) or `error`. Defaults to `idle`.
   */
  status?: BlockChatStatus;
  /** Runs when Stop is pressed while a reply is on its way. */
  onStop?: () => void;
  /** Shown under the composer while `status` is `error`. */
  errorMessage?: string;
  /** Replies the reader can send with one press, over the composer. */
  suggestions?: ChatPanelSuggestion[];
  /** The suggestions' accessible name. Defaults to "Suggested replies". */
  suggestionsLabel?: string;
  /** The message log's accessible name; `{title}` is the thread's title. Defaults to "Messages: {title}". */
  logLabel?: string;
  /** Beside the send button, at the start: attach, saved replies. */
  composerTools?: ReactNode;
  /** Turns the composer and suggestions off. */
  disabled?: boolean;
  /** Shown under a disabled composer, saying why. */
  disabledNote?: ReactNode;

  /** The narrow step's back button's accessible name, from the thread to the list. Required in a `split` panel. */
  backLabel?: string;
  /** A details column at the far end, from the wide step. `split` only. */
  aside?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
