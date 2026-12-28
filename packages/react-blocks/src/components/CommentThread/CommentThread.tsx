import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { Button, Tag, TextArea } from "@ui-organized/react";
import {
  COMMENT_COMPOSER_ROWS,
  COMMENT_THREAD_LABELS,
  blockCommentThreadStyles,
  canSubmitComment,
  commentComposerOutcome,
  commentFocusFallback,
  commentNameLabel,
  commentSubmission,
  cx,
  formatRemaining,
  isCommentSubmitKey,
  nextCommentFocus,
  type BlockCommentThreadStatus,
  type BlockPersonData,
} from "@ui-organized/blocks-core";
import { PersonAvatar } from "../../internal/collab.js";
import { useFocusFallback } from "../../internal/focus.js";
import { renderHost, useHostRef } from "../../internal/host.js";
import type {
  CommentComposer,
  CommentThreadComment,
  CommentThreadProps,
} from "./CommentThread.types.js";

/** A composer: the new comment's (`null`) or a reply's to the comment with this id. */
type Target = string | null;

/** What a comment's first focusable control is, to land on after a delete. */
const ACTION = ".block-comment-thread__actions button:not([disabled])";

/**
 * Comments with one level of replies, and a composer.
 *
 * The block holds no comments. A send hands the caller the trimmed text and
 * the comment it replies to; the composer keeps its own draft until the send
 * is done (`status` back to `idle`) and keeps it on `error`. Reply opens a
 * composer under its comment and moves focus into it; Cancel or Escape closes
 * it and puts focus back on Reply. After a delete, focus moves to the next
 * comment's first button (`nextCommentFocus`). A body is plain text with its
 * line breaks kept, never markup.
 */
export const CommentThread = forwardRef<HTMLElement, CommentThreadProps>(function CommentThread(
  {
    title,
    headingLevel = 2,
    countLabel,
    comments,
    onCommentSubmit,
    composer,
    replyComposer = composer,
    allowReplies = true,
    replyLabel,
    deleteLabel,
    onCommentDelete,
    deleteItemLabel = COMMENT_THREAD_LABELS.deleteItem,
    currentUser,
    status = "idle",
    errorMessage,
    maxLength,
    remainingLabel = COMMENT_THREAD_LABELS.remaining,
    empty,
    signedOut,
    repliesLabel = COMMENT_THREAD_LABELS.replies,
    render,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const root = useRef<HTMLElement | null>(null);
  const setRoot = useHostRef(root, ref);
  // A send clears the thread's composer, and its Post then disables itself
  // with focus still on it: focus goes to the composer's field.
  useFocusFallback(root, commentFocusFallback);

  const canWrite = signedOut == null;
  const replies = allowReplies && canWrite && replyLabel != null;

  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  // The composer that sent last, until its send is done; and the one that failed.
  const [sent, setSent] = useState<{ target: Target } | null>(null);
  const [failed, setFailed] = useState<{ target: Target } | null>(null);

  const replyField = useRef<HTMLTextAreaElement>(null);
  const rootField = useRef<HTMLTextAreaElement>(null);
  // Focus moves into a reply composer once it is drawn, and back to its Reply when it closes.
  const focusReply = useRef(false);
  const returnTo = useRef<string | null>(null);

  const replyButton = (id: string) =>
    root.current?.querySelector<HTMLElement>(
      `[data-comment-id="${CSS.escape(id)}"] > .block-comment-thread__item .block-comment-thread__reply`,
    );

  useEffect(() => {
    if (focusReply.current && replyTo != null) {
      focusReply.current = false;
      replyField.current?.focus();
    }
    if (replyTo == null && returnTo.current != null) {
      const id = returnTo.current;
      returnTo.current = null;
      replyButton(id)?.focus();
    }
  }, [replyTo]);

  const openReply = (id: string) => {
    if (replyTo === id) return closeReply();
    focusReply.current = true;
    setReplyTo(id);
    setReplyDraft("");
  };
  const closeReply = () => {
    if (replyTo == null) return;
    returnTo.current = replyTo;
    setReplyTo(null);
    setReplyDraft("");
  };

  // A send is done when `status` comes back to `idle`, and failed on `error`.
  useEffect(() => {
    if (sent == null) return;
    const outcome = commentComposerOutcome(status);
    if (outcome === "wait") return;
    setSent(null);
    if (outcome === "keep") {
      setFailed(sent);
      return;
    }
    setFailed(null);
    if (sent.target == null) setDraft("");
    else if (sent.target === replyTo) closeReply();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on a send's progress only
  }, [status, sent]);

  const submit = (target: Target) => {
    const text = target == null ? draft : replyDraft;
    const submission = commentSubmission(text, target);
    if (submission == null || !canSubmitComment(text, status)) return;
    setSent({ target });
    onCommentSubmit?.(submission);
  };

  // Where focus goes once a deleted comment has left `comments`: decided when
  // the button is pressed, while its neighbours are still known.
  const pending = useRef<{ removed: string; next: string | null; parent: string | null } | null>(
    null,
  );
  useEffect(() => {
    const move = pending.current;
    if (move == null || present(comments, move.removed)) return;
    pending.current = null;
    if (replyTo === move.removed) setReplyTo(null);
    // The neighbour's first action; a reply with none (not yours to delete)
    // hands it to the comment it answers; else the composer.
    const action = (id: string | null) =>
      id == null
        ? null
        : root.current?.querySelector<HTMLElement>(
            `[data-comment-id="${CSS.escape(id)}"] > .block-comment-thread__item ${ACTION}`,
          );
    (action(move.next) ?? action(move.parent) ?? rootField.current)?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the comments change
  }, [comments]);

  const remove = (id: string) => {
    const parent = comments.find((c) => c.replies?.some((r) => r.id === id))?.id ?? null;
    pending.current = { removed: id, next: nextCommentFocus(comments, id), parent };
    onCommentDelete?.(id);
  };

  const composerOf = (target: Target, words: CommentComposer, user?: BlockPersonData) => {
    const reply = target != null;
    const text = reply ? replyDraft : draft;
    const setText = reply ? setReplyDraft : setDraft;
    const sending = status === "submitting" && sent?.target === target;
    // On the composer whose send failed; with no send of its own to blame (the
    // page mounted in error), on the thread's own composer.
    const error =
      status === "error" &&
      (failed != null ? failed.target === target : sent == null && target == null);
    return (
      <Composer
        key={reply ? `reply-${target}` : "root"}
        reply={reply}
        words={words}
        user={user}
        text={text}
        setText={setText}
        sending={sending}
        error={error ? (errorMessage ?? true) : undefined}
        maxLength={maxLength}
        remaining={maxLength != null ? formatRemaining(remainingLabel, text, maxLength) : null}
        status={status}
        fieldRef={reply ? replyField : rootField}
        onSubmit={() => submit(target)}
        onCancel={reply ? closeReply : undefined}
      />
    );
  };

  const item = (comment: CommentThreadComment, isReply: boolean) => (
    <Comment
      comment={comment}
      replyLabel={!isReply && replies ? replyLabel : undefined}
      replyOpen={replyTo === comment.id}
      onReply={() => openReply(comment.id)}
      deleteLabel={
        comment.deletable && deleteLabel != null
          ? commentNameLabel(deleteItemLabel, comment.author.name)
          : undefined
      }
      deleteText={deleteLabel}
      onDelete={() => remove(comment.id)}
    />
  );

  return renderHost(
    "section",
    render,
    {
      "aria-labelledby": named ? undefined : titleId,
      ...props,
      className: cx(blockCommentThreadStyles(), className),
      ref: setRoot as Ref<never>,
    },
    <>
      <div className="block-comment-thread__header">
        {createElement(
          `h${headingLevel}`,
          { className: "block-comment-thread__title text-strong-heading-small" },
          <span id={titleId}>{title}</span>,
        )}
        {countLabel != null && (
          <p className="block-comment-thread__count text-default-body-medium">{countLabel}</p>
        )}
      </div>
      {comments.length > 0 ? (
        <ol className="block-comment-thread__list">
          {comments.map((comment) => (
            <li
              key={comment.id}
              className="block-comment-thread__comment"
              data-comment-id={comment.id}
            >
              {item(comment, false)}
              {replyTo === comment.id && composerOf(comment.id, replyComposer)}
              {comment.replies != null && comment.replies.length > 0 && (
                <ul
                  className="block-comment-thread__replies"
                  aria-label={commentNameLabel(repliesLabel, comment.author.name)}
                >
                  {comment.replies.map((reply) => (
                    <li
                      key={reply.id}
                      className="block-comment-thread__comment block-comment-thread__comment--reply"
                      data-comment-id={reply.id}
                    >
                      {item(reply, true)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      ) : (
        empty != null && <div className="block-comment-thread__empty">{empty}</div>
      )}
      {canWrite ? (
        composerOf(null, composer, currentUser)
      ) : (
        <div className="block-comment-thread__signed-out">{signedOut}</div>
      )}
    </>,
  );
});

/** Whether a comment, or a reply, is still in the thread. */
function present(comments: readonly CommentThreadComment[], id: string): boolean {
  return comments.some(
    (comment) => comment.id === id || (comment.replies ?? []).some((reply) => reply.id === id),
  );
}

/** One comment: its author's avatar, name, badge and time, its text, and its buttons. */
function Comment({
  comment,
  replyLabel,
  replyOpen,
  onReply,
  deleteLabel,
  deleteText,
  onDelete,
}: {
  comment: CommentThreadComment;
  replyLabel: string | undefined;
  replyOpen: boolean;
  onReply: () => void;
  deleteLabel: string | undefined;
  deleteText: string | undefined;
  onDelete: () => void;
}) {
  return (
    <div className="block-comment-thread__item">
      <div className="block-comment-thread__avatar">
        <PersonAvatar person={comment.author} />
      </div>
      <div className="block-comment-thread__main">
        <div className="block-comment-thread__meta">
          <span className="block-comment-thread__author text-emphasis-body-small">
            {comment.author.name}
          </span>
          {comment.badge != null && (
            <Tag
              variant="brand"
              appearance="subtle"
              size="sm"
              className="block-comment-thread__badge"
            >
              {comment.badge}
            </Tag>
          )}
          <time
            className="block-comment-thread__date text-default-body-small"
            dateTime={comment.dateTime}
          >
            {comment.date}
          </time>
          {comment.edited != null && (
            <span className="block-comment-thread__edited text-default-body-small">
              {comment.edited}
            </span>
          )}
        </div>
        <p className="block-comment-thread__body text-default-body-medium">{comment.body}</p>
        {(replyLabel != null || deleteLabel != null) && (
          <div className="block-comment-thread__actions">
            {replyLabel != null && (
              <Button
                intent="ghost"
                size="sm"
                className="block-comment-thread__reply"
                aria-expanded={replyOpen}
                onClick={onReply}
              >
                {replyLabel}
              </Button>
            )}
            {deleteLabel != null && (
              <Button
                intent="ghost"
                size="sm"
                className="block-comment-thread__delete"
                aria-label={deleteLabel}
                onClick={onDelete}
              >
                {deleteText}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** A composer: the text field, the characters left near the limit, and its buttons. */
function Composer({
  reply,
  words,
  user,
  text,
  setText,
  sending,
  error,
  maxLength,
  remaining,
  status,
  fieldRef,
  onSubmit,
  onCancel,
}: {
  reply: boolean;
  words: CommentComposer;
  user: BlockPersonData | undefined;
  text: string;
  setText: (text: string) => void;
  sending: boolean;
  error: string | true | undefined;
  maxLength: number | undefined;
  remaining: string | null;
  status: BlockCommentThreadStatus;
  fieldRef: Ref<HTMLTextAreaElement>;
  onSubmit: () => void;
  onCancel: (() => void) | undefined;
}) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };
  const keys = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isCommentSubmitKey(event.nativeEvent)) {
      event.preventDefault();
      onSubmit();
    } else if (event.key === "Escape" && onCancel != null) {
      event.preventDefault();
      onCancel();
    }
  };
  const field: ReactNode = (
    <TextArea
      ref={fieldRef}
      className="block-comment-thread__field"
      label={words.label}
      placeholder={words.placeholder}
      rows={COMMENT_COMPOSER_ROWS}
      resize="vertical"
      maxLength={maxLength}
      value={text}
      error={error}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={keys}
    />
  );

  return (
    <form
      className={cx(
        "block-comment-thread__composer",
        reply && "block-comment-thread__composer--reply",
      )}
      noValidate
      onSubmit={submit}
    >
      {!reply && user != null && (
        <div className="block-comment-thread__composer-avatar">
          <PersonAvatar person={user} />
        </div>
      )}
      <div className="block-comment-thread__composer-main">
        {field}
        <div className="block-comment-thread__composer-actions">
          {remaining != null && (
            <p className="block-comment-thread__remaining text-default-body-small" role="status">
              {remaining}
            </p>
          )}
          {onCancel != null && words.cancelLabel != null && (
            <Button
              intent="secondary"
              size="sm"
              className="block-comment-thread__cancel"
              onClick={onCancel}
            >
              {words.cancelLabel}
            </Button>
          )}
          <Button
            type="submit"
            size="sm"
            className="block-comment-thread__submit"
            disabled={!canSubmitComment(text) || (status === "submitting" && !sending)}
            loading={sending}
          >
            {words.submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
