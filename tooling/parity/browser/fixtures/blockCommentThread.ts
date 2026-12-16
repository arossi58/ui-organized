/**
 * The cases CommentThread is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: `title` and `countLabel` are text props in the
 * ports, and the comments, the composers' words and every label are data. A
 * person has a name and no avatar URL, so every Avatar draws its initials.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. CommentThread has two:
 *    `empty` (what stands in for no comments, over the composer) and
 *    `signedOut` (what stands in for the composer, and turns Reply off).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing: `signedOut` given at all is what hides the composer, so the
 *    answer has to be the same in every framework.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * No callback is needed for anything a case shows: Reply shows with
 * `replyLabel`, Delete with `deleteLabel` on a `deletable` comment, and a
 * reply composer opens and closes inside the block.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * Comments are `ol.block-comment-thread__list > li[data-comment-id]`, a
 * reply composer (when open) after the comment's `__item` and before its
 * replies, and the replies `ul.block-comment-thread__replies` named by
 * `commentNameLabel(repliesLabel, author)`. A reply has no Reply button.
 *
 * Every composer is a `form` (`noValidate`) holding the library TextArea
 * (`rows` 3, `resize` vertical, its label the composer's `label`), then
 * `__composer-actions`: the remaining-characters `p[role=status]` when there
 * is a `maxLength` (empty until `commentNearLimit`), Cancel (secondary, sm, a
 * reply composer with `cancelLabel` only) and the submit Button (sm),
 * disabled while the text is blank (`canSubmitComment`) and `loading` while
 * its own send is under way. With `status="error"` and no send of its own,
 * the thread's composer shows `errorMessage` on its field.
 *
 * Focus: Reply moves it into the reply's field; Escape and Cancel return it
 * to Reply; a deleted comment hands it to `nextCommentFocus`'s comment's
 * first action, else the parent's, else the thread's field.
 */
import type { BlockCommentData } from "@ui-organized/blocks-core";
import type { BlockCase, HeadingLevel, ParitySlots } from "./blockMarketing.js";

export type ParityCommentComposer = {
  label: string;
  placeholder?: string;
  submitLabel: string;
  cancelLabel?: string;
};

/** Slots: `empty`, `signedOut`. */
export type CommentThreadCaseProps = {
  title: string;
  headingLevel?: HeadingLevel;
  countLabel?: string;
  comments: BlockCommentData[];
  composer: ParityCommentComposer;
  replyComposer?: ParityCommentComposer;
  allowReplies?: boolean;
  replyLabel?: string;
  deleteLabel?: string;
  deleteItemLabel?: string;
  currentUser?: { name: string };
  status?: "idle" | "submitting" | "error";
  errorMessage?: string;
  maxLength?: number;
  remainingLabel?: string;
  repliesLabel?: string;
  "aria-label"?: string;
  slots?: ParitySlots;
};

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const you = { name: "Furio Giunta" };

/** Two comments, the first with two replies; every optional field somewhere. */
export const COMMENTS: BlockCommentData[] = [
  {
    id: "first",
    author: vinny,
    badge: "Author",
    body: "Thanks for reading.\nStart with the second half.",
    date: "2 days ago",
    dateTime: "2026-03-04T09:12:00Z",
    deletable: true,
    replies: [
      {
        id: "first-r1",
        author: bobby,
        body: "That part helped most.",
        date: "1 day ago",
        dateTime: "2026-03-05T10:30:00Z",
      },
      { id: "first-r2", author: you, body: "Same here.", date: "5 hours ago", deletable: true },
    ],
  },
  // No machine date, and edited.
  { id: "second", author: bobby, body: "Does this work for mint?", date: "Yesterday", edited: "Edited" },
];

export const COMMENT_COMPOSER: ParityCommentComposer = {
  label: "Add a comment",
  placeholder: "Share what worked for you",
  submitLabel: "Post comment",
};
export const REPLY_COMPOSER: ParityCommentComposer = {
  label: "Your reply",
  submitLabel: "Reply",
  cancelLabel: "Cancel",
};

const BASE = { title: "Comments", comments: COMMENTS, composer: COMMENT_COMPOSER };
const ACTIONS = { replyLabel: "Reply", deleteLabel: "Delete", replyComposer: REPLY_COMPOSER };

export const COMMENT_THREAD_CASES: BlockCase<CommentThreadCaseProps>[] = [
  // No Reply, no Delete: their labels are not given.
  { name: "default", props: BASE },
  { name: "count", props: { ...BASE, countLabel: "4 comments" } },
  { name: "headingLevel/3", props: { ...BASE, headingLevel: 3 } },
  { name: "actions", props: { ...BASE, ...ACTIONS } },
  { name: "allowReplies/false", props: { ...BASE, ...ACTIONS, allowReplies: false } },
  {
    name: "labels",
    props: {
      ...BASE,
      ...ACTIONS,
      deleteItemLabel: "Remove what {name} wrote",
      repliesLabel: "Answers to {name}",
    },
  },
  { name: "currentUser", props: { ...BASE, ...ACTIONS, currentUser: you } },
  { name: "maxLength", props: { ...BASE, maxLength: 500 } },
  { name: "status/submitting", props: { ...BASE, status: "submitting" } },
  {
    name: "status/error",
    props: { ...BASE, status: "error", errorMessage: "Couldn't post that. Try again." },
  },
  // An error with no words: the field is marked, with nothing said.
  { name: "status/error, no message", props: { ...BASE, status: "error" } },
  { name: "empty", props: { ...BASE, comments: [], slots: { empty: "No comments yet." } } },
  { name: "empty, no words", props: { ...BASE, comments: [] } },
  {
    name: "signedOut",
    props: { ...BASE, ...ACTIONS, slots: { signedOut: "Sign in to comment." } },
  },
  { name: "aria-label", props: { ...BASE, "aria-label": "Discussion" } },
];
