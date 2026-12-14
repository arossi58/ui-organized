import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  type AfterViewInit,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioButton, UioTag, UioTextArea, nextMachineId } from "@ui-organized/angular";
import {
  COMMENT_COMPOSER_ROWS,
  COMMENT_THREAD_LABELS,
  blockCommentThreadStyles,
  canSubmitComment,
  commentComposerOutcome,
  commentNameLabel,
  commentSubmission,
  formatRemaining,
  isCommentSubmitKey,
  nextCommentFocus,
} from "@ui-organized/blocks-core";
import { BlockPersonAvatar } from "./block-collab";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  CommentComposer,
  CommentThreadComment,
  CommentThreadPerson,
  CommentThreadStatus,
  CommentThreadSubmission,
} from "./types";

/** What stands in for the comments while there are none, over the composer. */
@Directive({ selector: "[uioCommentThreadEmpty]", standalone: true })
export class UioCommentThreadEmpty {}

/**
 * What stands in for the composer for a reader who can't write, such as a
 * sign-in link. Given at all, it hides the composer and every Reply.
 */
@Directive({ selector: "[uioCommentThreadSignedOut]", standalone: true })
export class UioCommentThreadSignedOut {}

/**
 * A composer's field: the library TextArea, whose value the thread holds.
 *
 * The TextArea takes its value as a form control does (`writeValue`,
 * `registerOnChange`), as `BlockField` plays it too, and has no `maxLength`
 * of its own, so this writes the attribute onto its `textarea`. Internal.
 */
@Directive({ selector: "div[uioTextArea][uioBlockCommentField]", standalone: true })
export class BlockCommentField implements AfterViewInit {
  readonly value = input<string>("");
  readonly maxLength = input<number | undefined>(undefined);
  readonly valueChange = output<string>();

  private readonly control = inject(UioTextArea);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    this.control.registerOnChange((next) => this.valueChange.emit(next));
    effect(() => {
      const value = this.value();
      untracked(() => this.control.writeValue(value));
    });
    effect(() => {
      this.maxLength();
      untracked(() => this.writeMaxLength());
    });
  }

  ngAfterViewInit(): void {
    this.writeMaxLength();
  }

  focus(): void {
    this.textarea()?.focus();
  }

  private textarea(): HTMLTextAreaElement | null {
    return this.host.querySelector("textarea");
  }

  private writeMaxLength(): void {
    const textarea = this.textarea();
    const max = this.maxLength();
    if (textarea == null) return;
    if (max == null) textarea.removeAttribute("maxlength");
    else textarea.setAttribute("maxlength", String(max));
  }
}

/** A composer: the new comment's (`null`) or a reply's to the comment with this id. */
type Target = string | null;

/** A comment's first enabled button, to land on after a delete. */
const ACTION = ".block-comment-thread__actions button:not([disabled])";

/** A comment, with what its template needs worked out once. */
interface CommentEntry {
  comment: CommentThreadComment;
  replyLabel: string | undefined;
  deleteLabel: string | undefined;
}

interface ThreadEntry extends CommentEntry {
  repliesLabel: string | undefined;
  replies: CommentEntry[];
}

/**
 * Comments with one level of replies, and a composer.
 *
 * The block holds no comments. A send hands you the trimmed text and the
 * comment it replies to through `(commentSubmit)`; the composer keeps its own
 * draft until the send is done (`status` back to `idle`) and keeps it on
 * `error`. Reply opens a composer under its comment and moves focus into it;
 * Cancel or Escape closes it and puts focus back on Reply. Ctrl or Cmd with
 * Enter sends. After a delete, once the comment has left `comments`, focus
 * moves to the next comment's first button. A body is plain text with its line
 * breaks kept, never markup.
 *
 * ```html
 * <section
 *   uioCommentThread
 *   title="Comments"
 *   [comments]="comments()"
 *   [composer]="{ label: 'Add a comment', submitLabel: 'Post comment' }"
 *   replyLabel="Reply"
 *   [status]="status()"
 *   (commentSubmit)="send($event)"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioCommentThread]",
  standalone: true,
  imports: [BlockCommentField, BlockPersonAvatar, NgTemplateOutlet, UioButton, UioTag, UioTextArea],
  template: `
    <div class="block-comment-thread__header">
      @switch (headingLevel()) {
        @case (1) {
          <h1 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h1>
        }
        @case (3) {
          <h3 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h3>
        }
        @case (4) {
          <h4 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h4>
        }
        @case (5) {
          <h5 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h5>
        }
        @case (6) {
          <h6 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h6>
        }
        @default {
          <h2 [class]="titleClass">
            <span [id]="titleId">{{ title() }}</span>
          </h2>
        }
      }
      @if (countLabel() != null) {
        <p class="block-comment-thread__count text-default-body-medium">{{ countLabel() }}</p>
      }
    </div>
    @if (entries().length > 0) {
      <ol class="block-comment-thread__list">
        @for (entry of entries(); track entry.comment.id) {
          <li class="block-comment-thread__comment" [attr.data-comment-id]="entry.comment.id">
            <ng-container
              [ngTemplateOutlet]="item"
              [ngTemplateOutletContext]="{ $implicit: entry }"
            />
            @if (replyTo() === entry.comment.id) {
              <ng-container
                [ngTemplateOutlet]="composerTemplate"
                [ngTemplateOutletContext]="{ $implicit: entry.comment.id }"
              />
            }
            @if (entry.replies.length > 0) {
              <ul class="block-comment-thread__replies" [attr.aria-label]="entry.repliesLabel">
                @for (reply of entry.replies; track reply.comment.id) {
                  <li
                    class="block-comment-thread__comment block-comment-thread__comment--reply"
                    [attr.data-comment-id]="reply.comment.id"
                  >
                    <ng-container
                      [ngTemplateOutlet]="item"
                      [ngTemplateOutletContext]="{ $implicit: reply }"
                    />
                  </li>
                }
              </ul>
            }
          </li>
        }
      </ol>
    } @else if (empty()) {
      <div class="block-comment-thread__empty">
        <ng-content select="[uioCommentThreadEmpty]" />
      </div>
    }
    @if (signedOut()) {
      <div class="block-comment-thread__signed-out">
        <ng-content select="[uioCommentThreadSignedOut]" />
      </div>
    } @else {
      <ng-container
        [ngTemplateOutlet]="composerTemplate"
        [ngTemplateOutletContext]="{ $implicit: null }"
      />
    }

    <ng-template #item let-entry>
      <div class="block-comment-thread__item">
        <div class="block-comment-thread__avatar">
          <div
            uioBlockPersonAvatar
            [name]="entry.comment.author.name"
            [src]="entry.comment.author.avatar"
          ></div>
        </div>
        <div class="block-comment-thread__main">
          <div class="block-comment-thread__meta">
            <span class="block-comment-thread__author text-emphasis-body-small">{{
              entry.comment.author.name
            }}</span>
            @if (entry.comment.badge != null) {
              <span
                uioTag
                [variant]="'brand'"
                [appearance]="'subtle'"
                [size]="'sm'"
                class="block-comment-thread__badge"
                >{{ entry.comment.badge }}</span
              >
            }
            <time
              class="block-comment-thread__date text-default-body-small"
              [attr.datetime]="entry.comment.dateTime"
              >{{ entry.comment.date }}</time
            >
            @if (entry.comment.edited != null) {
              <span class="block-comment-thread__edited text-default-body-small">{{
                entry.comment.edited
              }}</span>
            }
          </div>
          <!-- Its line breaks are kept (white-space: pre-line), so no space around it. -->
          <p
            class="block-comment-thread__body text-default-body-medium"
            [textContent]="entry.comment.body"
          ></p>
          @if (entry.replyLabel != null || entry.deleteLabel != null) {
            <div class="block-comment-thread__actions">
              @if (entry.replyLabel != null) {
                <button
                  uioButton
                  [intent]="'ghost'"
                  [size]="'sm'"
                  class="block-comment-thread__reply"
                  [attr.aria-expanded]="replyTo() === entry.comment.id"
                  (click)="openReply(entry.comment.id)"
                >
                  {{ entry.replyLabel }}
                </button>
              }
              @if (entry.deleteLabel != null) {
                <button
                  uioButton
                  [intent]="'ghost'"
                  [size]="'sm'"
                  class="block-comment-thread__delete"
                  [attr.aria-label]="entry.deleteLabel"
                  (click)="remove(entry.comment.id)"
                >
                  {{ deleteLabel() }}
                </button>
              }
            </div>
          }
        </div>
      </div>
    </ng-template>

    <ng-template #composerTemplate let-target>
      <form
        [class]="
          target == null
            ? 'block-comment-thread__composer'
            : 'block-comment-thread__composer block-comment-thread__composer--reply'
        "
        novalidate
        (submit)="$event.preventDefault(); submit(target)"
      >
        @if (target == null && currentUser(); as user) {
          <div class="block-comment-thread__composer-avatar">
            <div uioBlockPersonAvatar [name]="user.name" [src]="user.avatar"></div>
          </div>
        }
        <div class="block-comment-thread__composer-main">
          <div
            uioTextArea
            uioBlockCommentField
            class="block-comment-thread__field"
            [label]="wordsOf(target).label"
            [placeholder]="wordsOf(target).placeholder"
            [rows]="rows"
            [resize]="'vertical'"
            [maxLength]="maxLength()"
            [error]="errorOf(target)"
            [value]="textOf(target)"
            (valueChange)="setText(target, $event)"
            (keydown)="keys(target, $event)"
          ></div>
          <div class="block-comment-thread__composer-actions">
            @if (maxLength() != null) {
              <p class="block-comment-thread__remaining text-default-body-small" role="status">
                {{ remainingOf(target) }}
              </p>
            }
            @if (target != null && wordsOf(target).cancelLabel != null) {
              <button
                uioButton
                [intent]="'secondary'"
                [size]="'sm'"
                class="block-comment-thread__cancel"
                (click)="closeReply()"
              >
                {{ wordsOf(target).cancelLabel }}
              </button>
            }
            <button
              uioButton
              [type]="'submit'"
              [size]="'sm'"
              class="block-comment-thread__submit"
              [disabled]="submitDisabled(target)"
              [loading]="sendingOf(target)"
            >
              {{ wordsOf(target).submitLabel }}
            </button>
          </div>
        </div>
      </form>
    </ng-template>
  `,
  host: {
    "[class]": "hostClass",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioCommentThread {
  /** The thread's title. */
  readonly title = input.required<string>();
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** A line beside the title, such as "4 comments". */
  readonly countLabel = input<string | undefined>(undefined);
  /** The comments, oldest first, each with one level of replies. */
  readonly comments = input.required<readonly CommentThreadComment[]>();
  /** The thread's composer: its field's label and placeholder, and its button's text. */
  readonly composer = input.required<CommentComposer>();
  /** A reply composer's words. Defaults to `composer`'s. */
  readonly replyComposer = input<CommentComposer | undefined>(undefined);
  /** Whether a comment can be replied to. Defaults to true; Reply also needs `replyLabel`. */
  readonly allowReplies = input(true);
  /** Reply's text. Without it there is no Reply. */
  readonly replyLabel = input<string | undefined>(undefined);
  /** Delete's text, on a `deletable` comment. Without it there is no Delete. */
  readonly deleteLabel = input<string | undefined>(undefined);
  /** Delete's accessible name. `{name}` is the author's. Defaults to "Delete comment by {name}". */
  readonly deleteItemLabel = input<string>(COMMENT_THREAD_LABELS.deleteItem);
  /** The reader, whose avatar sits beside the thread's composer. */
  readonly currentUser = input<CommentThreadPerson | undefined>(undefined);
  /** Where the last send is: `idle`, `submitting` or `error`. Defaults to `idle`. */
  readonly status = input<CommentThreadStatus>("idle");
  /** What went wrong, under the field of the composer that sent, while `status` is `error`. */
  readonly errorMessage = input<string | undefined>(undefined);
  /** The most characters a comment takes. Near it, a status line says how many are left. */
  readonly maxLength = input<number | undefined>(undefined);
  /** The characters-left words. `{count}` is the number. Defaults to "Characters left: {count}". */
  readonly remainingLabel = input<string>(COMMENT_THREAD_LABELS.remaining);
  /** The name of a comment's replies list. `{name}` is the author's. Defaults to "Replies to {name}". */
  readonly repliesLabel = input<string>(COMMENT_THREAD_LABELS.replies);

  /** A comment was sent: its trimmed text, and the comment it replies to. */
  readonly commentSubmit = output<CommentThreadSubmission>();
  /** A comment's Delete was pressed: its id. */
  readonly commentDelete = output<string>();

  protected readonly empty = contentChild(UioCommentThreadEmpty);
  protected readonly signedOut = contentChild(UioCommentThreadSignedOut);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly titleClass = "block-comment-thread__title text-strong-heading-small";
  protected readonly hostClass = blockCommentThreadStyles();
  protected readonly rows = COMMENT_COMPOSER_ROWS;

  protected readonly draft = signal("");
  protected readonly replyTo = signal<string | null>(null);
  protected readonly replyDraft = signal("");
  /** The composer that sent last, until its send is done; and the one that failed. */
  private readonly sent = signal<{ target: Target } | null>(null);
  private readonly failed = signal<{ target: Target } | null>(null);

  /** Replies are open to a reader who can write, with words for Reply. */
  private readonly replies = computed(
    () => this.allowReplies() && !this.signedOut() && this.replyLabel() != null,
  );

  protected readonly entries = computed<ThreadEntry[]>(() => {
    const replies = this.replies();
    const replyLabel = this.replyLabel();
    const repliesLabel = this.repliesLabel();
    const entry = (comment: CommentThreadComment, isReply: boolean): CommentEntry => ({
      comment,
      replyLabel: !isReply && replies ? replyLabel : undefined,
      deleteLabel:
        comment.deletable && this.deleteLabel() != null
          ? commentNameLabel(this.deleteItemLabel(), comment.author.name)
          : undefined,
    });
    return this.comments().map((comment) => ({
      ...entry(comment, false),
      repliesLabel:
        comment.replies != null && comment.replies.length > 0
          ? commentNameLabel(repliesLabel, comment.author.name)
          : undefined,
      replies: (comment.replies ?? []).map((reply) => entry(reply, true)),
    }));
  });

  /**
   * Where focus goes once a deleted comment has left `comments`: decided when
   * the button is pressed, while its neighbours are still known.
   */
  private pending: { removed: string; next: string | null; parent: string | null } | null = null;

  constructor() {
    // A send is done when `status` comes back to `idle`, and failed on `error`.
    effect(() => {
      const status = this.status();
      const sent = this.sent();
      untracked(() => {
        if (sent == null) return;
        const outcome = commentComposerOutcome(status);
        if (outcome === "wait") return;
        this.sent.set(null);
        if (outcome === "keep") {
          this.failed.set(sent);
          return;
        }
        this.failed.set(null);
        if (sent.target == null) this.draft.set("");
        else if (sent.target === this.replyTo()) this.closeReply();
      });
    });

    afterRenderEffect(() => {
      const comments = this.comments();
      untracked(() => {
        const move = this.pending;
        if (move == null || present(comments, move.removed)) return;
        this.pending = null;
        if (this.replyTo() === move.removed) this.replyTo.set(null);
        // The neighbour's first action; a reply with none (not yours to
        // delete) hands it to the comment it answers; else the composer.
        const action = (id: string | null) =>
          id == null ? null : this.itemOf(id)?.querySelector<HTMLElement>(ACTION);
        (action(move.next) ?? action(move.parent) ?? this.rootField())?.focus();
      });
    });
  }

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected wordsOf(target: Target): CommentComposer {
    return target == null ? this.composer() : (this.replyComposer() ?? this.composer());
  }

  protected textOf(target: Target): string {
    return target == null ? this.draft() : this.replyDraft();
  }

  protected setText(target: Target, text: string): void {
    (target == null ? this.draft : this.replyDraft).set(text);
  }

  protected sendingOf(target: Target): boolean {
    return this.status() === "submitting" && this.sent()?.target === target;
  }

  protected submitDisabled(target: Target): boolean {
    return (
      !canSubmitComment(this.textOf(target)) ||
      (this.status() === "submitting" && !this.sendingOf(target))
    );
  }

  /**
   * On the composer whose send failed; with no send of its own to blame (the
   * page mounted in error), on the thread's own composer.
   */
  protected errorOf(target: Target): string | true | undefined {
    const failed = this.failed();
    const error =
      this.status() === "error" &&
      (failed != null ? failed.target === target : this.sent() == null && target == null);
    return error ? (this.errorMessage() ?? true) : undefined;
  }

  protected remainingOf(target: Target): string {
    const max = this.maxLength();
    return max != null ? formatRemaining(this.remainingLabel(), this.textOf(target), max) : "";
  }

  protected keys(target: Target, event: KeyboardEvent): void {
    if (isCommentSubmitKey(event)) {
      event.preventDefault();
      this.submit(target);
    } else if (event.key === "Escape" && target != null) {
      event.preventDefault();
      this.closeReply();
    }
  }

  protected submit(target: Target): void {
    const text = this.textOf(target);
    const submission = commentSubmission(text, target);
    if (submission == null || !canSubmitComment(text, this.status())) return;
    this.sent.set({ target });
    this.commentSubmit.emit(submission);
  }

  protected openReply(id: string): void {
    if (this.replyTo() === id) {
      this.closeReply();
      return;
    }
    this.replyTo.set(id);
    this.replyDraft.set("");
    afterNextRender(() => this.replyField()?.focus(), { injector: this.injector });
  }

  protected closeReply(): void {
    const id = this.replyTo();
    if (id == null) return;
    this.replyTo.set(null);
    this.replyDraft.set("");
    afterNextRender(
      () => this.itemOf(id)?.querySelector<HTMLElement>(".block-comment-thread__reply")?.focus(),
      { injector: this.injector },
    );
  }

  protected remove(id: string): void {
    const comments = this.comments();
    const parent = comments.find((c) => c.replies?.some((r) => r.id === id))?.id ?? null;
    this.pending = { removed: id, next: nextCommentFocus(comments, id), parent };
    this.commentDelete.emit(id);
  }

  /** A comment's own row (`__item`), not its replies'. */
  private itemOf(id: string): HTMLElement | null {
    const comment = [...this.hostElement.querySelectorAll<HTMLElement>("[data-comment-id]")].find(
      (el) => el.dataset["commentId"] === id,
    );
    return comment?.querySelector<HTMLElement>(":scope > .block-comment-thread__item") ?? null;
  }

  private replyField(): HTMLTextAreaElement | null {
    return this.hostElement.querySelector(".block-comment-thread__composer--reply textarea");
  }

  private rootField(): HTMLTextAreaElement | null {
    return this.hostElement.querySelector(
      ".block-comment-thread__composer:not(.block-comment-thread__composer--reply) textarea",
    );
  }
}

/** Whether a comment, or a reply, is still in the thread. */
function present(comments: readonly CommentThreadComment[], id: string): boolean {
  return comments.some(
    (comment) => comment.id === id || (comment.replies ?? []).some((reply) => reply.id === id),
  );
}
