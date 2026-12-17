/**
 * The cases ChatPanel is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title`, `listTitle`, `threadTitle`,
 * `threadDescription` and `disabledNote` are text props in the ports (the
 * last two are drawn in a `p`, so never a slot), and the conversations, the
 * messages, the composer's words and every label are data. A person has a
 * name and no avatar URL, so every Avatar draws its initials.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. ChatPanel has seven:
 *    `listActions`, `listHeader`, `emptyConversations`, `threadActions`,
 *    `emptyMessages`, `composerTools` and `aside`.
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: `aside` given at all adds `block-chat-panel--aside`.
 *  - A message's `content` and `actions` are per-item slots, `item-content`
 *    and `item-actions` (React's `messageContent` and `messageActions`): a
 *    message with the field gets the slot, one without gets nothing, and the
 *    messages reach the block with the fields still on them. `item-content`
 *    takes the place of the message's Bubble.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── The frame ───────────────────────────────────────────────────────────────
 *
 * The panel's narrow step is a container query on its own width, so a case
 * shows it by `frame: "narrow"`, also the fixture's to read: the block goes
 * inside `<div class="parity-frame" style="max-inline-size: 30rem">`, and
 * without `frame` it is mounted bare. `style` is outside the contract, so
 * each framework may spell the declaration its own way.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The root carries `data-view` (`chatView`). A split panel's children are
 * the visually hidden `h{level}` naming it, `.block-chat-panel__list`, the
 * thread and the aside; a single panel's only child is the thread, its
 * heading the `h{level}` with the title's id on an inner `span`.
 *
 * A conversation is `li[data-conversation-id]` with a native `button`
 * (`aria-current="true"` when open) stretched over the row, the Avatar
 * (`sm`, `alt=""`, `aria-hidden`), a `time`, the preview, the badge Tag
 * (`subtle`, `sm`, `badgeTone` or neutral) and the unread Tag (`brand`,
 * `solid`, `sm`, its number `aria-hidden` then `conversationUnreadLabel`
 * visually hidden).
 *
 * The thread is the library MessageScroller named by `chatLogLabel`; a
 * message is `Message` (align from `chatMessageSide`, avatar and author only
 * on a `start` message with an author) holding a Bubble
 * (`chatBubbleVariant`) or `item-content`, then `p.__message-error`; its
 * footer the `time` and `div.__message-actions`. A system message is a
 * `Marker`. Typing is a `Marker` (`align` start, `pending`). The composer is
 * the suggestions group, the library PromptInput (status `chatPromptStatus`),
 * the note, and `p.block-chat-panel__error[role=alert]`, always drawn and
 * empty unless `status` is `error`.
 */
import type {
  BlockChatLayout,
  BlockChatMessageData,
  BlockChatStatus,
  BlockChatSuggestionData,
  BlockConversationData,
} from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

/** A message, and its per-item slots' text. */
export type ParityChatMessage = BlockChatMessageData & { content?: string; actions?: string };

/** Slots: `listActions`, `listHeader`, `emptyConversations`, `threadActions`, `emptyMessages`, `composerTools`, `aside`. */
export type ChatPanelCaseProps = {
  layout?: BlockChatLayout;
  title: string;
  headingLevel?: HeadingLevel;
  conversations?: BlockConversationData[];
  defaultConversationId?: string | null;
  listTitle?: string;
  unreadCountLabel?: string;
  threadTitle?: string;
  threadDescription?: string;
  messages: ParityChatMessage[];
  typing?: { label: string };
  composer: { label: string; placeholder?: string; submitLabel: string; stopLabel?: string };
  defaultDraft?: string;
  status?: BlockChatStatus;
  errorMessage?: string;
  suggestions?: BlockChatSuggestionData[];
  suggestionsLabel?: string;
  logLabel?: string;
  disabled?: boolean;
  disabledNote?: string;
  backLabel?: string;
  "aria-label"?: string;
  /** The fixture's to read: mount the block in a 30rem frame. */
  frame?: "narrow";
  slots?: ParitySlots;
};

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const agent = { name: "Furio Giunta" };

export const CONVERSATIONS: BlockConversationData[] = [
  {
    id: "vinny",
    title: "Vinny Rossi",
    person: vinny,
    preview: "Is task 42 done?",
    date: "10:24",
    dateTime: "2026-03-06T10:24:00Z",
    unread: 2,
    badge: "Urgent",
    badgeTone: "error",
  },
  // No machine date, a neutral badge.
  {
    id: "bobby",
    title: "Bobby Baccalieri",
    person: bobby,
    preview: "Thanks!",
    date: "Yesterday",
    badge: "New",
  },
  // No person, no preview, no date.
  { id: "team", title: "Team room", unread: 1 },
];

/** Every role and every optional field somewhere. */
export const MESSAGES: ParityChatMessage[] = [
  { id: "m0", role: "system", text: "Vinny opened a chat" },
  {
    id: "m1",
    role: "assistant",
    author: vinny,
    text: "Is task 42 done?",
    date: "10:21",
    dateTime: "2026-03-06T10:21:00Z",
  },
  { id: "m2", role: "user", text: "Nearly.\nBy noon.", date: "10:22" },
  // The other side with no author: no avatar, no header.
  { id: "m3", role: "assistant", text: "Great." },
  { id: "m4", role: "user", text: "Here it is", error: "Not sent", actions: "Retry" },
];

/** A message drawn by the caller in place of its Bubble. */
const RICH: ParityChatMessage[] = [
  {
    id: "r1",
    role: "assistant",
    author: agent,
    text: "A table",
    content: "Table of results",
    actions: "Copy",
  },
  { id: "r2", role: "user", text: "Thanks" },
];

const COMPOSER = { label: "Reply", placeholder: "Write a reply", submitLabel: "Send reply" };
const SPLIT = {
  title: "Inbox",
  listTitle: "Conversations",
  backLabel: "Back to conversations",
  conversations: CONVERSATIONS,
  messages: MESSAGES,
  composer: COMPOSER,
};
const SINGLE = {
  layout: "single" as const,
  title: "Chat with us",
  messages: MESSAGES,
  composer: { ...COMPOSER, stopLabel: "Stop reply" },
};
const SUGGESTIONS: BlockChatSuggestionData[] = [
  { id: "s1", label: "Yes" },
  { id: "s2", label: "Not yet", text: "Not yet, sorry." },
];

export const CHAT_PANEL_CASES: BlockCase<ChatPanelCaseProps>[] = [
  // The first conversation opens; the wide step shows both panes.
  { name: "default", props: SPLIT },
  { name: "defaultConversationId", props: { ...SPLIT, defaultConversationId: "bobby" } },
  // An unknown id opens the first.
  { name: "defaultConversationId, unknown", props: { ...SPLIT, defaultConversationId: "gone" } },
  // `null` opens none: the thread is named by the panel.
  { name: "defaultConversationId/null", props: { ...SPLIT, defaultConversationId: null } },
  { name: "headingLevel/3", props: { ...SPLIT, headingLevel: 3 } },
  { name: "no listTitle", props: { ...SPLIT, listTitle: undefined } },
  {
    name: "labels",
    props: {
      ...SPLIT,
      unreadCountLabel: "{count} new",
      logLabel: "{title}: messages",
      threadTitle: "Task 42",
    },
  },
  {
    name: "list slots",
    props: { ...SPLIT, slots: { listActions: "New", listHeader: "Search" } },
  },
  {
    name: "no conversations",
    props: {
      ...SPLIT,
      conversations: [],
      messages: [],
      slots: { emptyConversations: "No conversations yet.", emptyMessages: "Nothing open." },
    },
  },
  {
    name: "thread header",
    props: {
      ...SPLIT,
      threadDescription: "Usually replies in 2 minutes.",
      slots: { threadActions: "Close" },
    },
  },
  { name: "messages, rich", props: { ...SPLIT, messages: RICH } },
  { name: "typing", props: { ...SPLIT, typing: { label: "Vinny is typing" } } },
  { name: "draft", props: { ...SPLIT, defaultDraft: "Almost done" } },
  { name: "suggestions", props: { ...SPLIT, suggestions: SUGGESTIONS } },
  {
    name: "suggestions, labelled",
    props: { ...SPLIT, suggestions: SUGGESTIONS, suggestionsLabel: "Quick replies" },
  },
  { name: "status/sending", props: { ...SINGLE, suggestions: SUGGESTIONS, status: "sending" } },
  { name: "status/streaming", props: { ...SINGLE, status: "streaming" } },
  {
    name: "status/error",
    props: { ...SINGLE, status: "error", errorMessage: "That didn't send." },
  },
  {
    name: "disabled",
    props: {
      ...SINGLE,
      suggestions: SUGGESTIONS,
      disabled: true,
      disabledNote: "This chat is closed.",
    },
  },
  { name: "composerTools", props: { ...SINGLE, slots: { composerTools: "Attach" } } },
  { name: "layout/single", props: SINGLE },
  {
    name: "layout/single, description",
    props: {
      ...SINGLE,
      threadDescription: "Usually replies in 2 minutes.",
      slots: { threadActions: "Close" },
    },
  },
  // `aside` is a split panel's alone: a single one leaves it out.
  { name: "aside", props: { ...SPLIT, slots: { aside: "Details" } } },
  { name: "aside, single", props: { ...SINGLE, slots: { aside: "Details" } } },
  { name: "narrow", props: { ...SPLIT, frame: "narrow" } },
  { name: "aria-label", props: { ...SPLIT, "aria-label": "Support" } },
];
