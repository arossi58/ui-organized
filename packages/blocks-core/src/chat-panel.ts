/**
 * ChatPanel: a conversation list beside a message thread with a composer.
 * Covers support chat and an AI assistant.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/chat-panel.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockChatLayout,
  BlockChatMessageData,
  BlockChatStatus,
  BlockChatSuggestionData,
  BlockConversationData,
} from "./collab.js";
import { blockCountLabel } from "./shared.js";

/** Which of a split ChatPanel's two panes shows on the narrow step. */
export type BlockChatView = "list" | "thread";

/** A ChatPanel's root: its layout, and (on the narrow step) which pane shows. */
export const blockChatPanelStyles = cva("block-chat-panel", {
  variants: {
    layout: {
      split: "block-chat-panel--split",
      single: "block-chat-panel--single",
    } satisfies Record<BlockChatLayout, string>,
    aside: {
      true: "block-chat-panel--aside",
      false: "",
    },
  },
  defaultVariants: { layout: "split", aside: false },
});

export type BlockChatPanelVariants = VariantProps<typeof blockChatPanelStyles>;

/** The English defaults of a ChatPanel's screen-reader labels. */
export const CHAT_PANEL_LABELS = {
  /** A conversation's unread count, in words. */
  unread: "Unread: {count}",
  /** The name of the row of suggested replies. */
  suggestions: "Suggested replies",
  /** The message log's name, with the thread's title in it. */
  log: "Messages: {title}",
} as const;

/**
 * The message log's accessible name: every `{title}` in `template` replaced
 * by the thread's title. Never the title alone, which names the section of
 * a single panel, and two regions of one name are one too many.
 */
export function chatLogLabel(template: string = CHAT_PANEL_LABELS.log, title: string): string {
  return template.split("{title}").join(title);
}

/** What a suggestion sends: its `text`, or its label. */
export function chatSuggestionText(
  suggestion: Pick<BlockChatSuggestionData, "label" | "text">,
): string {
  return suggestion.text ?? suggestion.label;
}

/** A conversation's unread count in words, such as "Unread: 2". Empty for none. */
export function conversationUnreadLabel(
  template: string = CHAT_PANEL_LABELS.unread,
  count: number | undefined,
): string {
  return count != null && count > 0 ? blockCountLabel(template, count) : "";
}

/**
 * The conversation a split ChatPanel shows: the one asked for when the list
 * has it, else the first. `null` asks for none, and is `null` with no
 * conversations too.
 */
export function chatConversation(
  conversations: readonly Pick<BlockConversationData, "id">[],
  id: string | null | undefined,
): string | null {
  if (id === null) return null;
  if (id !== undefined && conversations.some((conversation) => conversation.id === id)) return id;
  return conversations[0]?.id ?? null;
}

/**
 * Which pane a ChatPanel shows on the narrow step, where the list and the
 * thread take turns: always the thread in a `single` panel; in a `split` one,
 * the list until a conversation is open and the reader has asked for the
 * thread (`showing`), and the list again after Back. Both show from the wide
 * step whatever this says.
 */
export function chatView(
  layout: BlockChatLayout | undefined,
  conversationId: string | null | undefined,
  showing: BlockChatView | null | undefined,
): BlockChatView {
  if (layout === "single") return "thread";
  if (conversationId == null) return "list";
  return showing ?? "list";
}

/**
 * The library PromptInput's status for a ChatPanel's: `idle` is `ready` and
 * `sending` is `submitted` (the AI SDK's words, which PromptInput takes).
 */
export function chatPromptStatus(
  status: BlockChatStatus | undefined,
): "ready" | "submitted" | "streaming" | "error" {
  switch (status) {
    case "sending":
      return "submitted";
    case "streaming":
      return "streaming";
    case "error":
      return "error";
    default:
      return "ready";
  }
}

/** Whether a reply is on its way, when a suggestion can't be sent and Send is Stop. */
export function chatBusy(status: BlockChatStatus | undefined): boolean {
  return status === "sending" || status === "streaming";
}

/**
 * How a message is drawn: a note across the thread (`system`), the reader's
 * own at the end (`user`), or the other side's at the start (`assistant`).
 */
export function chatMessageSide(
  message: Pick<BlockChatMessageData, "role">,
): "note" | "end" | "start" {
  if (message.role === "system") return "note";
  return message.role === "user" ? "end" : "start";
}

/** The Bubble variant of a message: `error` when it failed, `brand` for the reader's own, else `neutral`. */
export function chatBubbleVariant(
  message: Pick<BlockChatMessageData, "role" | "error">,
): "brand" | "neutral" | "error" {
  if (message.error != null) return "error";
  return message.role === "user" ? "brand" : "neutral";
}
