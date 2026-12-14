/**
 * CommentThread: comments with one level of replies, and a composer.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/comment-thread.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCommentSubmission } from "./collab.js";
import { blockCountLabel } from "./shared.js";

/** Where a CommentThread's sending is: ready, under way, or failed. */
export type BlockCommentThreadStatus = "idle" | "submitting" | "error";

/** A CommentThread's root. Not a section band, so it carries no section classes. */
export const blockCommentThreadStyles = cva("block-comment-thread");

export type BlockCommentThreadVariants = VariantProps<typeof blockCommentThreadStyles>;

/** What the thread's logic reads of a comment: its id and its replies. */
export interface BlockCommentNode {
  id: string;
  replies?: readonly BlockCommentNode[];
}

/** The English defaults of a CommentThread's screen-reader labels. */
export const COMMENT_THREAD_LABELS = {
  /** A delete button's accessible name. */
  deleteItem: "Delete comment by {name}",
  /** The characters left, said near the limit. */
  remaining: "Characters left: {count}",
  /** The name of a comment's list of replies. */
  replies: "Replies to {name}",
} as const;

/** How many rows a composer's text field starts with. */
export const COMMENT_COMPOSER_ROWS = 3;

/**
 * How many comments there are, replies included. A reply's own `replies` are
 * not drawn, so they are not counted.
 */
export function commentCount(comments: readonly Omit<BlockCommentNode, "id">[]): number {
  return comments.reduce((sum, comment) => sum + 1 + (comment.replies?.length ?? 0), 0);
}

/**
 * Where focus goes once a deleted comment has left the thread: the comment
 * after it at its own level, else the one before it, else (for a reply) the
 * comment it replied to. `null` when nothing is left to go to, where the
 * adapters focus the composer.
 *
 * Decided while the comment is still in `comments`, when it is pressed.
 */
export function nextCommentFocus(
  comments: readonly BlockCommentNode[],
  deletedId: string,
): string | null {
  const top = comments.findIndex((comment) => comment.id === deletedId);
  if (top !== -1) return comments[top + 1]?.id ?? comments[top - 1]?.id ?? null;
  for (const comment of comments) {
    const replies = comment.replies ?? [];
    const index = replies.findIndex((reply) => reply.id === deletedId);
    if (index !== -1) return replies[index + 1]?.id ?? replies[index - 1]?.id ?? comment.id;
  }
  return comments[0]?.id ?? null;
}

/**
 * What a composer hands the caller: the text trimmed, and the comment it
 * replies to. `null` for text that is only whitespace, which is never sent.
 */
export function commentSubmission(
  text: string,
  parentId?: string | null,
): BlockCommentSubmission | null {
  const body = text.trim();
  if (body === "") return null;
  return parentId != null ? { body, parentId } : { body };
}

/** Whether a composer's text can be sent: not whitespace alone, and not while sending. */
export function canSubmitComment(text: string, status?: BlockCommentThreadStatus): boolean {
  return status !== "submitting" && text.trim() !== "";
}

/** How many characters are left under `maxLength`, never below 0. */
export function commentRemaining(text: string, maxLength: number): number {
  return Math.max(0, maxLength - text.length);
}

/**
 * Whether the characters left are near the limit, so worth saying: a tenth of
 * `maxLength` or 20, whichever is more.
 */
export function commentNearLimit(text: string, maxLength: number): boolean {
  return commentRemaining(text, maxLength) <= Math.max(20, Math.ceil(maxLength / 10));
}

/**
 * The characters-left line for a composer: empty until the text is near the
 * limit, so a polite live region says it only then, and empty while there is
 * no text at all, so the region is empty on the first render.
 */
export function formatRemaining(
  template: string = COMMENT_THREAD_LABELS.remaining,
  text: string,
  maxLength: number | undefined,
): string {
  if (maxLength == null || text === "" || !commentNearLimit(text, maxLength)) return "";
  return blockCountLabel(template, commentRemaining(text, maxLength));
}

/** A label with the comment's author in it: every `{name}` in `template` replaced. */
export function commentNameLabel(template: string, name: string): string {
  return template.split("{name}").join(name);
}

/**
 * Whether a key press sends a composer: Enter with Cmd or Ctrl. Plain Enter
 * adds a line, and composition (an IME choosing a word) never sends.
 */
export function isCommentSubmitKey(event: {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  isComposing?: boolean;
}): boolean {
  return event.key === "Enter" && !event.isComposing && (!!event.metaKey || !!event.ctrlKey);
}

/**
 * What a composer does when the thread's `status` changes after it sent:
 * `clear` its text (it went from `submitting` back to `idle`, or straight to
 * `idle` when the caller never marked it sending), `keep` it (`error`), or
 * `wait` (still `submitting`).
 */
export function commentComposerOutcome(
  status: BlockCommentThreadStatus | undefined,
): "clear" | "keep" | "wait" {
  if (status === "submitting") return "wait";
  return status === "error" ? "keep" : "clear";
}
