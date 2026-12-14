import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockCommentComposerData,
  BlockCommentData,
  BlockCommentSubmission,
  BlockCommentThreadStatus,
  BlockPersonData,
} from "@ui-organized/blocks-core";

/** One comment, with one level of replies. */
export type CommentThreadComment = BlockCommentData;

/**
 * What a composer says: its field's label (drawn above it), its placeholder
 * and its buttons. blocks-core's shape, every field a string.
 */
export type CommentComposer = BlockCommentComposerData;

/** The same as `CommentComposer`, under the block's own name. */
export type CommentThreadComposer = CommentComposer;

/** What `onCommentSubmit` receives: the trimmed text, and the comment it replies to, if any. */
export type CommentThreadSubmission = BlockCommentSubmission;

/** Where the thread's sending is: ready, under way, or failed. */
export type CommentThreadStatus = BlockCommentThreadStatus;

export interface CommentThreadProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** What the thread is, such as "Comments". It names the section. */
  title: ReactNode;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Beside the title, your own words for how many there are, such as "12 comments". */
  countLabel?: ReactNode;
  /** The comments, oldest first, each with its replies. */
  comments: CommentThreadComment[];
  /**
   * Runs with the trimmed text, and the comment it replies to, when a
   * composer is sent. Add the comment from here; set `status` meanwhile.
   */
  onCommentSubmit?: (submission: CommentThreadSubmission) => void;
  /** The new-comment composer's words. */
  composer: CommentComposer;
  /** A reply composer's words. Defaults to `composer`'s. */
  replyComposer?: CommentComposer;
  /** Draws a reply button on each comment. Defaults to true. */
  allowReplies?: boolean;
  /** The reply button's text, such as "Reply". Required while replies are allowed. */
  replyLabel?: string;
  /** The delete button's text, drawn on each comment marked `deletable`. */
  deleteLabel?: string;
  /** Runs with a comment's id when its delete button is pressed. Remove it from here. */
  onCommentDelete?: (id: string) => void;
  /** A delete button's accessible name, with `{name}` in it. Defaults to "Delete comment by {name}". */
  deleteItemLabel?: string;
  /** Who is writing, for the composer's avatar. */
  currentUser?: BlockPersonData;
  /**
   * Where the last send is. A composer's text is cleared when this goes from
   * `submitting` back to `idle` (or stays `idle`), and kept on `error`.
   * Defaults to `idle`.
   */
  status?: CommentThreadStatus;
  /** Shown under the composer that sent, while `status` is `error`. */
  errorMessage?: string;
  /** The most characters a comment may have. */
  maxLength?: number;
  /** The characters left, with `{count}` in it, shown and said near the limit. Defaults to "Characters left: {count}". */
  remainingLabel?: string;
  /** Shown in place of the list when there are no comments yet. */
  empty?: ReactNode;
  /** Shown in place of the composer, such as a sign-in link. It also hides the reply buttons. */
  signedOut?: ReactNode;
  /** The name of a comment's list of replies, with `{name}` in it. Defaults to "Replies to {name}". */
  repliesLabel?: string;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
