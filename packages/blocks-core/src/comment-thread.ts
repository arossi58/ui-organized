/**
 * CommentThread: comments with one level of replies, and a composer.
 *
 * The recipe for the block's root and its pure logic, shared by every adapter.
 * The markup each adapter renders is written out at the top of
 * `styles/comment-thread.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockCommentSubmission, BlockCommentThreadStatus } from "./collab.js";
import type { BlockFocusElement } from "./focus.js";
import { blockCountLabel, blockLabel, blockNextFocus } from "./shared.js";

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
  if (comments.some((comment) => comment.id === deletedId)) {
    return blockNextFocus(comments, deletedId);
  }
  for (const comment of comments) {
    const replies = comment.replies ?? [];
    if (replies.some((reply) => reply.id === deletedId)) {
      return blockNextFocus(replies, deletedId) ?? comment.id;
    }
  }
  return blockNextFocus(comments, deletedId);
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
  return blockLabel(template, { name });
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

/**
 * Where focus goes when a composer's submit is disabled under it
 * (`blockFocusFallback`): its own text field. The thread's Post disables
 * itself once its send is done and its text cleared, with focus still on it,
 * and the field is where the next comment is written. `null` for any other
 * control.
 */
export function commentFocusFallback(lost: BlockFocusElement): BlockFocusElement | null {
  if (!lost.matches(".block-comment-thread__submit")) return null;
  const composer = lost.closest(".block-comment-thread__composer") as BlockFocusElement | null;
  return (composer?.querySelectorAll("textarea")[0] as BlockFocusElement | undefined) ?? null;
}
