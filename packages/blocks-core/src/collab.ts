/**
 * Wave 6's collaboration and productivity blocks (ActivityFeed, CommentThread,
 * ChatPanel, KanbanBoard, TodoList, EventCalendar and OnboardingChecklist):
 * their variants, and the data their lists are made of, with every text field
 * a `string`.
 *
 * The same convention as the other contract files (`data.ts`, `showcase.ts`,
 * `forms.ts`, `content.ts`, `commerce.ts`, `app.ts`): each adapter re-exports
 * these shapes and extends them with its own slot fields and its own way to
 * render a link (BLOCKS.md, "Ports").
 *
 * These are app blocks, and every one is controlled: the caller holds the
 * items, and a block reports what the person did through a callback. None
 * stores, sends, fetches or sorts. Dates a block must place on a grid arrive
 * as ISO strings and are never formatted by the block: the text to show comes
 * beside them, or from a formatter the caller passes.
 */

import type { BlockTestimonialAuthorData } from "./data.js";
import type { BlockStatusTone } from "./app.js";

// ── Shared ──────────────────────────────────────────────────────────────────

/** Who did something: a name, an optional role or handle, and an avatar. */
export type BlockPersonData = BlockTestimonialAuthorData;

/** A moment, as it is shown and as a machine reads it. */
export interface BlockMomentData {
  /** As it is shown, such as "2 hours ago" or "3 March". */
  date: string;
  /** The same moment as an ISO string, for `<time dateTime>`. */
  dateTime?: string;
}

/**
 * What a composer says: its text field's name and placeholder. Each block's
 * composer adds the words on its buttons.
 */
export interface BlockComposerData {
  /** The text field's label or accessible name, such as "Add a comment". */
  label: string;
  /** The text field's placeholder. */
  placeholder?: string;
}

// ── ActivityFeed ────────────────────────────────────────────────────────────

/** How an ActivityFeed is drawn: rows with avatars (`feed`) or a rail of markers (`timeline`). */
export type BlockActivityFeedVariant = "feed" | "timeline";

/** One thing that happened. */
export interface BlockActivityItemData extends BlockMomentData {
  id: string;
  /** Who did it. Without one the item shows its icon. */
  actor?: BlockPersonData;
  /** A registered icon's name, for an item with no actor, or the timeline's marker. */
  icon?: string;
  /** The marker's colour. */
  tone?: BlockStatusTone;
  /** What happened, as one sentence, such as "Rowan closed the order". */
  text: string;
  /** More about it under the sentence, such as a quoted comment. */
  detail?: string;
  /** Makes the item a link. */
  href?: string;
  /** Draws the item as not yet seen. */
  unread?: boolean;
}

/** A run of items under one heading, such as "Today". */
export interface BlockActivityGroupData {
  /** A stable key. Defaults to the title. */
  id?: string;
  title: string;
  items: BlockActivityItemData[];
}

// ── CommentThread ───────────────────────────────────────────────────────────

/** Where a CommentThread's sending is: ready, under way, or failed. */
export type BlockCommentThreadStatus = "idle" | "submitting" | "error";

/** A CommentThread composer's words: its field's, and its buttons'. */
export interface BlockCommentComposerData extends BlockComposerData {
  /** The send button's text, such as "Post comment". */
  submitLabel: string;
  /** A reply composer's cancel button's text. Without one, a reply composer closes on Escape alone. */
  cancelLabel?: string;
}

/** One comment, with one level of replies. */
export interface BlockCommentData extends BlockMomentData {
  id: string;
  author: BlockPersonData;
  /** The comment, as plain text. Line breaks are kept. */
  body: string;
  /** A short label beside the name, such as "Author". */
  badge?: string;
  /** Shown beside the date, such as "Edited". */
  edited?: string;
  /** Replies to this comment. A reply's own `replies` are not drawn. */
  replies?: BlockCommentData[];
  /** Whether the reader may delete it. */
  deletable?: boolean;
}

/** What a CommentThread hands the caller when a comment is sent. */
export interface BlockCommentSubmission {
  /** The trimmed text. */
  body: string;
  /** The comment being replied to, or nothing for a new top-level comment. */
  parentId?: string;
}

// ── ChatPanel ───────────────────────────────────────────────────────────────

/** How a ChatPanel is laid out: a conversation list beside the thread (`split`) or the thread alone (`single`). */
export type BlockChatLayout = "split" | "single";

/** Where a ChatPanel's reply is: ready, being sent, being answered (a stream is arriving), or failed. */
export type BlockChatStatus = "idle" | "sending" | "streaming" | "error";

/** A ChatPanel composer's words: its field's, and its send button's names. */
export interface BlockChatComposerData extends BlockComposerData {
  /** The send button's accessible name, such as "Send message". */
  submitLabel: string;
  /** The send button's name while a reply is on its way and it stops it. Defaults to PromptInput's, "Stop". */
  stopLabel?: string;
}

/** The other side is writing: the words shown beside the typing indicator, and said once. */
export interface BlockChatTypingData {
  label: string;
}

/** One conversation in the list. */
export interface BlockConversationData extends Partial<BlockMomentData> {
  id: string;
  title: string;
  /** The last message, cut short by the block's CSS, not by the caller. */
  preview?: string;
  /** Who it is with, for its avatar. */
  person?: BlockPersonData;
  /** How many messages are unread. */
  unread?: number;
  /** A short label, such as "Urgent". */
  badge?: string;
  badgeTone?: BlockStatusTone;
}

/** One message in the thread. Its `date`, when it has one, is shown under it. */
export interface BlockChatMessageData extends Partial<BlockMomentData> {
  id: string;
  /** Whose it is: the reader's own (`user`), the other side's (`assistant`), or a note in the middle (`system`). */
  role: "user" | "assistant" | "system";
  /** The message, as plain text. */
  text: string;
  /** Who sent it, for a name and avatar above an `assistant` message. */
  author?: BlockPersonData;
  /** Marks a message that did not send, with the words to show. */
  error?: string;
}

/** A reply the reader can send with one press. */
export interface BlockChatSuggestionData {
  id: string;
  label: string;
  /** What is sent. Defaults to the label. */
  text?: string;
}

// ── KanbanBoard ─────────────────────────────────────────────────────────────

/** A short label on a card, such as "Bug". */
export interface BlockKanbanTagData {
  /** A stable key. Defaults to the label and its place. */
  id?: string;
  label: string;
  tone?: BlockStatusTone;
}

/** One card on a board. */
export interface BlockKanbanCardData {
  id: string;
  title: string;
  description?: string;
  /** Short labels under the title. */
  tags?: BlockKanbanTagData[];
  /** Who it belongs to. */
  assignees?: BlockPersonData[];
  /** A line at the card's foot, such as a due date. */
  meta?: string;
  /** Makes the title a link. */
  href?: string;
}

/** One column of a board, with its cards in order. */
export interface BlockKanbanColumnData {
  id: string;
  title: string;
  cards: BlockKanbanCardData[];
  /** The most cards it should hold. Over it, the count is drawn as a warning; the block refuses nothing. */
  limit?: number;
}

/** What a KanbanBoard reports when a card is moved. */
export interface BlockKanbanMove {
  cardId: string;
  fromColumnId: string;
  toColumnId: string;
  /** Its place among the destination column's cards after the move. */
  toIndex: number;
}

// ── TodoList ────────────────────────────────────────────────────────────────

/** Which tasks a TodoList shows. */
export type BlockTodoFilter = "all" | "active" | "completed";

/** The field a TodoList adds tasks from: its name, its placeholder and its button's text. */
export interface BlockTodoAddData extends BlockComposerData {
  /** The button's text, such as "Add". */
  submitLabel: string;
}

/** One task. */
export interface BlockTodoItemData {
  id: string;
  label: string;
  completed?: boolean;
  /** A line under the label, such as a due date. */
  description?: string;
  disabled?: boolean;
}

// ── EventCalendar ───────────────────────────────────────────────────────────

/** How an EventCalendar shows its time: a month grid, a week or a day of hours, or a list by day. */
export type BlockCalendarView = "month" | "week" | "day" | "agenda";

/** The first day of a week: 0 is Sunday, 1 Monday, and so on to 6, Saturday. */
export type BlockCalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** One event. Times are local ISO strings with no zone, as the caller means them to be read. */
export interface BlockCalendarEventData {
  id: string;
  title: string;
  /** `YYYY-MM-DD` for an all-day event, `YYYY-MM-DDTHH:mm` otherwise. */
  start: string;
  /** The same form as `start`. An all-day event's end is its last day, inclusive. */
  end: string;
  allDay?: boolean;
  /** Its colour, from the chart palette's slots, so calendars can be told apart. */
  color?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** Where or with whom, shown under the title where there is room. */
  description?: string;
}

/** The days an EventCalendar is showing, reported when the reader moves. Both are `YYYY-MM-DD`, inclusive. */
export interface BlockCalendarRange {
  start: string;
  end: string;
  view: BlockCalendarView;
  /** The day the view is anchored on. */
  date: string;
}

// ── OnboardingChecklist ─────────────────────────────────────────────────────

/** One step of getting started. */
export interface BlockOnboardingTaskData {
  id: string;
  title: string;
  description?: string;
  completed?: boolean;
  /** The label of its action, such as "Invite teammates". */
  actionLabel?: string;
  /** Makes the action a link. Without it the action is a button that reports the task. */
  href?: string;
  /** Lets the reader tick it off by hand. */
  checkable?: boolean;
}
