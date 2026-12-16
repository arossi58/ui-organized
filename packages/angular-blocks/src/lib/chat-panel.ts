import {
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioBubble,
  UioButton,
  UioMarker,
  UioMessage,
  UioMessageAvatar,
  UioMessageFooter,
  UioMessageHeader,
  UioMessageScroller,
  UioPromptInput,
  UioPromptInputTools,
  UioTag,
  internalGlyph as glyph,
  nextMachineId,
} from "@ui-organized/angular";
import {
  CHAT_PANEL_LABELS,
  blockChatPanelStyles,
  blockHeadingLevelBelow,
  chatBubbleVariant,
  chatBusy,
  chatConversation,
  chatLogLabel,
  chatMessageSide,
  chatPromptStatus,
  chatSuggestionText,
  chatView,
  conversationUnreadLabel,
  type BlockChatView,
} from "@ui-organized/blocks-core";
import { BlockPersonAvatar, BlockUnreadCount } from "./block-collab";
import { blockLabelledBy } from "./block-section";
import type {
  BlockHeadingLevel,
  ChatPanelComposer,
  ChatPanelConversation,
  ChatPanelLayout,
  ChatPanelMessage,
  ChatPanelMessageContext,
  ChatPanelStatus,
  ChatPanelSuggestion,
  ChatPanelTyping,
} from "./types";

/** Actions at the end of the list's header, such as New conversation. */
@Directive({ selector: "[uioChatPanelListActions]", standalone: true })
export class UioChatPanelListActions {}

/** Above the conversations, under the list's header: a search field, a filter. */
@Directive({ selector: "[uioChatPanelListHeader]", standalone: true })
export class UioChatPanelListHeader {}

/** In the list's place when there are no conversations. */
@Directive({ selector: "[uioChatPanelEmptyConversations]", standalone: true })
export class UioChatPanelEmptyConversations {}

/** Actions at the end of the thread's header. */
@Directive({ selector: "[uioChatPanelThreadActions]", standalone: true })
export class UioChatPanelThreadActions {}

/** In the thread when it has no messages. */
@Directive({ selector: "[uioChatPanelEmptyMessages]", standalone: true })
export class UioChatPanelEmptyMessages {}

/** Tools in the composer's footer, beside Send: attach, a model picker. */
@Directive({ selector: "[uioChatPanelComposerTools]", standalone: true })
export class UioChatPanelComposerTools {}

/** A third column beside a split panel's thread: the contact's details. */
@Directive({ selector: "[uioChatPanelAside]", standalone: true })
export class UioChatPanelAside {}

type MessagePredicate = (message: ChatPanelMessage) => boolean;

/**
 * Which messages a per-message template draws: the directive's own value, a
 * function of the message, or every message when the attribute is bare.
 */
function drawsFor(when: MessagePredicate | "" | undefined, message: ChatPanelMessage): boolean {
  return typeof when === "function" ? when(message) : true;
}

/**
 * A message drawn by the caller in place of its Bubble: a table, a card, rich
 * text. An `ng-template` given the message as `let-message` and its place as
 * `let-index="index"`. Bare, it draws every message; given a function
 * (`[uioChatPanelMessageContent]="isRich"`), only the messages it says yes to,
 * and the rest keep their Bubble.
 *
 * ```html
 * <ng-template [uioChatPanelMessageContent]="hasTable" let-message>…</ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioChatPanelMessageContent]", standalone: true })
export class UioChatPanelMessageContent {
  readonly template = inject<TemplateRef<ChatPanelMessageContext>>(TemplateRef);
  /** The messages it draws. Every one when the attribute is bare. */
  readonly when = input<MessagePredicate | "" | undefined>(undefined, {
    alias: "uioChatPanelMessageContent",
  });

  static ngTemplateContextGuard(
    _dir: UioChatPanelMessageContent,
    context: unknown,
  ): context is ChatPanelMessageContext {
    return true;
  }
}

/**
 * A message's actions in its footer, beside its time: copy, retry. An
 * `ng-template` with `let-message`, drawing every message unless given a
 * function (`[uioChatPanelMessageActions]="failed"`) that picks them.
 */
@Directive({ selector: "ng-template[uioChatPanelMessageActions]", standalone: true })
export class UioChatPanelMessageActions {
  readonly template = inject<TemplateRef<ChatPanelMessageContext>>(TemplateRef);
  /** The messages it draws. Every one when the attribute is bare. */
  readonly when = input<MessagePredicate | "" | undefined>(undefined, {
    alias: "uioChatPanelMessageActions",
  });

  static ngTemplateContextGuard(
    _dir: UioChatPanelMessageActions,
    context: unknown,
  ): context is ChatPanelMessageContext {
    return true;
  }
}

/** A conversation, with what the template needs worked out once. */
interface ConversationEntry {
  conversation: ChatPanelConversation;
  current: boolean;
  unread: string;
}

/** A message, with what the template needs worked out once. */
interface MessageEntry {
  message: ChatPanelMessage;
  side: "note" | "end" | "start";
  author: ChatPanelMessage["author"];
  variant: ReturnType<typeof chatBubbleVariant>;
  context: ChatPanelMessageContext;
  content: TemplateRef<ChatPanelMessageContext> | undefined;
  actions: TemplateRef<ChatPanelMessageContext> | undefined;
}

/**
 * A conversation list beside a message thread with a composer: an inbox, a
 * support chat, an AI assistant.
 *
 * The block holds no messages. Opening a conversation is reported through
 * `(conversationChange)`, sending through `(messageSend)`; the caller adds the
 * message and sets `status` while a reply is on its way. The thread is the
 * library MessageScroller (a log named by the thread's title, which follows
 * new messages while the reader is at the end), the composer the library
 * PromptInput (Enter sends, Shift+Enter breaks a line).
 *
 * Below 45rem of its own width a `split` panel shows the list or the thread,
 * never both: opening a conversation shows the thread and moves focus to its
 * heading, and Back returns to the list and to that conversation.
 *
 * `conversationId` and `draft` are yours when you bind them; unbound, the
 * block keeps them, starting from `defaultConversationId` (the first
 * conversation) and `defaultDraft`. The title names the section, unless
 * `aria-label` or `aria-labelledby` on the host does.
 *
 * ```html
 * <section
 *   uioChatPanel
 *   title="Inbox"
 *   listTitle="Conversations"
 *   backLabel="Back to conversations"
 *   [conversations]="conversations()"
 *   [messages]="messages()"
 *   [composer]="{ label: 'Reply', submitLabel: 'Send' }"
 *   [status]="status()"
 *   (conversationChange)="open($event)"
 *   (messageSend)="send($event)"
 * ></section>
 * ```
 */
@Component({
  selector: "[uioChatPanel]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    BlockPersonAvatar,
    BlockUnreadCount,
    UioBubble,
    UioButton,
    UioMarker,
    UioMessage,
    UioMessageAvatar,
    UioMessageFooter,
    UioMessageHeader,
    UioMessageScroller,
    UioPromptInput,
    UioPromptInputTools,
    UioTag,
  ],
  template: `
    <ng-template
      #heading
      let-level="level"
      let-className="className"
      let-id="id"
      let-tabindex="tabindex"
      let-spanId="spanId"
      let-text="text"
    >
      <ng-template #words>
        @if (spanId) {
          <span [id]="spanId">{{ text }}</span>
        } @else {
          {{ text }}
        }
      </ng-template>
      @switch (level) {
        @case (1) {
          <h1 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h1>
        }
        @case (3) {
          <h3 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h3>
        }
        @case (4) {
          <h4 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h4>
        }
        @case (5) {
          <h5 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h5>
        }
        @case (6) {
          <h6 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h6>
        }
        @default {
          <h2 [class]="className" [attr.id]="id" [attr.tabindex]="tabindex">
            <ng-container [ngTemplateOutlet]="words" />
          </h2>
        }
      }
    </ng-template>
    @if (split()) {
      <ng-container
        [ngTemplateOutlet]="heading"
        [ngTemplateOutletContext]="{
          level: headingLevel(),
          className: 'block-chat-panel__title',
          id: titleId,
          text: title(),
        }"
      />
      <div class="block-chat-panel__list">
        @if (listTitle() != null || listActions()) {
          <div class="block-chat-panel__list-header">
            @if (listTitle() != null) {
              <ng-container
                [ngTemplateOutlet]="heading"
                [ngTemplateOutletContext]="{
                  level: below(),
                  className: 'block-chat-panel__list-title text-strong-body-large',
                  text: listTitle(),
                }"
              />
            }
            @if (listActions()) {
              <div class="block-chat-panel__list-actions">
                <ng-content select="[uioChatPanelListActions]" />
              </div>
            }
          </div>
        }
        @if (listHeader()) {
          <div class="block-chat-panel__list-tools">
            <ng-content select="[uioChatPanelListHeader]" />
          </div>
        }
        @if (conversationEntries().length > 0) {
          <ul class="block-chat-panel__conversations">
            @for (entry of conversationEntries(); track entry.conversation.id) {
              <li
                [class]="conversationClass(entry)"
                [attr.data-conversation-id]="entry.conversation.id"
              >
                @if (entry.conversation.person; as person) {
                  <div class="block-chat-panel__conversation-media">
                    <div uioBlockPersonAvatar [name]="person.name" [src]="person.avatar"></div>
                  </div>
                }
                <div class="block-chat-panel__conversation-main">
                  <div class="block-chat-panel__conversation-top">
                    <button
                      type="button"
                      class="block-chat-panel__conversation-button text-emphasis-body-medium"
                      [attr.aria-current]="entry.current ? 'true' : null"
                      (click)="choose(entry.conversation.id)"
                    >
                      {{ entry.conversation.title }}
                    </button>
                    @if (entry.conversation.date != null) {
                      <time
                        class="block-chat-panel__conversation-date text-default-body-small"
                        [attr.datetime]="entry.conversation.dateTime"
                        >{{ entry.conversation.date }}</time
                      >
                    }
                  </div>
                  @if (entry.conversation.preview != null) {
                    <p class="block-chat-panel__conversation-preview text-default-body-small">
                      {{ entry.conversation.preview }}
                    </p>
                  }
                </div>
                @if (entry.conversation.badge != null || entry.unread !== "") {
                  <div class="block-chat-panel__conversation-end">
                    @if (entry.conversation.badge != null) {
                      <span
                        uioTag
                        [variant]="entry.conversation.badgeTone ?? 'neutral'"
                        [appearance]="'subtle'"
                        [size]="'sm'"
                        >{{ entry.conversation.badge }}</span
                      >
                    }
                    @if (entry.unread !== "") {
                      <span
                        uioBlockUnreadCount
                        class="block-chat-panel__unread"
                        [count]="entry.conversation.unread ?? 0"
                        [label]="entry.unread"
                        [srClass]="'block-chat-panel__sr'"
                      ></span>
                    }
                  </div>
                }
              </li>
            }
          </ul>
        } @else if (emptyConversations()) {
          <div class="block-chat-panel__no-conversations">
            <ng-content select="[uioChatPanelEmptyConversations]" />
          </div>
        }
      </div>
    }
    <div class="block-chat-panel__thread">
      <div class="block-chat-panel__thread-header">
        @if (split()) {
          <button
            uioButton
            [intent]="'ghost'"
            [size]="'sm'"
            [icon]="back$"
            [attr.aria-label]="backLabel()"
            class="block-chat-panel__back"
            (click)="back()"
          ></button>
        }
        <div class="block-chat-panel__thread-heading">
          <ng-container
            [ngTemplateOutlet]="heading"
            [ngTemplateOutletContext]="{
              level: split() ? below() : headingLevel(),
              className: 'block-chat-panel__thread-title text-strong-body-large',
              tabindex: split() ? '-1' : null,
              spanId: split() ? null : titleId,
              text: threadHeading(),
            }"
          />
          @if (threadDescription() != null) {
            <p class="block-chat-panel__thread-description text-default-body-small">
              {{ threadDescription() }}
            </p>
          }
        </div>
        @if (threadActions()) {
          <div class="block-chat-panel__thread-actions">
            <ng-content select="[uioChatPanelThreadActions]" />
          </div>
        }
      </div>
      <div
        uioMessageScroller
        class="block-chat-panel__log"
        [label]="logName()"
        [streaming]="status() === 'streaming'"
      >
        @if (messages().length === 0 && emptyMessages()) {
          <div class="block-chat-panel__no-messages">
            <ng-content select="[uioChatPanelEmptyMessages]" />
          </div>
        }
        @for (entry of messageEntries(); track entry.message.id) {
          @if (entry.side === "note") {
            <div
              uioMarker
              class="block-chat-panel__system"
              [attr.data-message-id]="entry.message.id"
            >
              {{ entry.message.text }}
            </div>
          } @else {
            <div
              uioMessage
              [align]="entry.side"
              class="block-chat-panel__message"
              [attr.data-message-id]="entry.message.id"
            >
              @if (entry.author; as author) {
                <div uioMessageAvatar>
                  <div uioBlockPersonAvatar [name]="author.name" [src]="author.avatar"></div>
                </div>
              }
              @if (entry.author; as author) {
                <div uioMessageHeader>{{ author.name }}</div>
              }
              @if (entry.content; as content) {
                <ng-container
                  [ngTemplateOutlet]="content"
                  [ngTemplateOutletContext]="entry.context"
                />
              } @else {
                <div uioBubble [variant]="entry.variant">{{ entry.message.text }}</div>
              }
              @if (entry.message.error != null) {
                <!-- [textContent]: no whitespace around the text, as React has none. -->
                <p
                  class="block-chat-panel__message-error text-default-body-small"
                  [textContent]="entry.message.error"
                ></p>
              }
              @if (entry.message.date != null || entry.actions) {
                <div uioMessageFooter>
                  @if (entry.message.date != null) {
                    <time
                      class="block-chat-panel__message-date"
                      [attr.datetime]="entry.message.dateTime"
                      >{{ entry.message.date }}</time
                    >
                  }
                  @if (entry.actions; as actions) {
                    <div class="block-chat-panel__message-actions">
                      <ng-container
                        [ngTemplateOutlet]="actions"
                        [ngTemplateOutletContext]="entry.context"
                      />
                    </div>
                  }
                </div>
              }
            </div>
          }
        }
        @if (typing(); as typingNow) {
          <div uioMarker [align]="'start'" pending class="block-chat-panel__typing">
            {{ typingNow.label }}
          </div>
        }
      </div>
      <div class="block-chat-panel__composer">
        @if (suggestions(); as suggestions) {
          @if (suggestions.length > 0) {
            <div
              class="block-chat-panel__suggestions"
              role="group"
              [attr.aria-label]="suggestionsLabel()"
            >
              @for (suggestion of suggestions; track suggestion.id) {
                <button
                  uioButton
                  [intent]="'secondary'"
                  [size]="'sm'"
                  class="block-chat-panel__suggestion"
                  [disabled]="disabled() || busy()"
                  (click)="messageSend.emit(suggestionText(suggestion))"
                >
                  {{ suggestion.label }}
                </button>
              }
            </div>
          }
        }
        <form
          uioPromptInput
          class="block-chat-panel__prompt"
          [label]="composer().label"
          [placeholder]="composer().placeholder"
          [submitLabel]="composer().submitLabel"
          [stopLabel]="composer().stopLabel"
          [status]="promptStatus()"
          [disabled]="disabled()"
          [value]="text()"
          (valueChange)="changeDraft($event)"
          (submitted)="messageSend.emit($event)"
          (stop)="stop.emit()"
        >
          @if (composerTools()) {
            <div uioPromptInputTools>
              <ng-content select="[uioChatPanelComposerTools]" />
            </div>
          }
        </form>
        @if (disabled() && disabledNote() != null) {
          <p class="block-chat-panel__note text-default-body-small">{{ disabledNote() }}</p>
        }
        <!-- [textContent]: a space in an empty alert gives it a line box, 8px of it. -->
        <p
          class="block-chat-panel__error text-default-body-small"
          role="alert"
          [textContent]="status() === 'error' ? (errorMessage() ?? '') : ''"
        ></p>
      </div>
    </div>
    @if (split() && aside()) {
      <div class="block-chat-panel__aside">
        <ng-content select="[uioChatPanelAside]" />
      </div>
    }
  `,
  host: {
    "[class]": "hostClass()",
    "[attr.data-view]": "view()",
    "[attr.aria-labelledby]": "labelledBy()",
    "[attr.title]": "null",
  },
})
export class UioChatPanel {
  /** `split`: the conversation list beside the thread; `single`: the thread alone. Defaults to `split`. */
  readonly layout = input<ChatPanelLayout>("split");
  /**
   * The panel's name: a visually hidden heading in a `split` panel, the
   * thread's heading in a `single` one, and the log's name when the thread
   * has no title of its own.
   */
  readonly title = input.required<string>();
  /** The title's heading level; the list's and the thread's headings are one below. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);

  /** The conversations a `split` panel lists. */
  readonly conversations = input<readonly ChatPanelConversation[]>([]);
  /**
   * The open conversation's id. Bound, it is yours; unbound, the block keeps
   * it. `null` opens none; an id the list lacks opens the first.
   */
  readonly conversationId = input<string | null | undefined>(undefined);
  /** The conversation open at first while `conversationId` is unset. Defaults to the first. */
  readonly defaultConversationId = input<string | null | undefined>(undefined);
  /** The list's heading. None draws no heading. */
  readonly listTitle = input<string | undefined>(undefined);
  /** A conversation's unread count in words, `{count}` standing for the number. Defaults to "Unread: {count}". */
  readonly unreadCountLabel = input<string>(CHAT_PANEL_LABELS.unread);

  /** The thread's heading. Defaults to the open conversation's title, else `title`. */
  readonly threadTitle = input<string | undefined>(undefined);
  /** A line under the thread's heading. */
  readonly threadDescription = input<string | undefined>(undefined);
  /** The thread's messages, oldest first. */
  readonly messages = input.required<readonly ChatPanelMessage[]>();
  /** A typing indicator at the end of the thread: `{ label: "Vinny is typing" }`. */
  readonly typing = input<ChatPanelTyping | undefined>(undefined);

  /** The composer's words: its field's label and placeholder, Send's and Stop's names. */
  readonly composer = input.required<ChatPanelComposer>();
  /** The composer's text. Bound, it is yours (`[(draft)]`); unbound, the block keeps it. */
  readonly draft = input<string | undefined>(undefined);
  /** The composer's text at first while `draft` is unset. Defaults to empty. */
  readonly defaultDraft = input("");
  /** Where the reply is: `idle`, `sending`, `streaming` or `error`. Defaults to `idle`. */
  readonly status = input<ChatPanelStatus>("idle");
  /** Said in the alert under the composer while `status` is `error`. */
  readonly errorMessage = input<string | undefined>(undefined);
  /** Replies the reader can send with one press, above the composer. */
  readonly suggestions = input<readonly ChatPanelSuggestion[] | undefined>(undefined);
  /** The suggestions' group name. Defaults to "Suggested replies". */
  readonly suggestionsLabel = input<string>(CHAT_PANEL_LABELS.suggestions);
  /** The log's name, `{title}` standing for the thread's heading. Defaults to "Messages: {title}". */
  readonly logLabel = input<string>(CHAT_PANEL_LABELS.log);
  /** Turns the composer and the suggestions off. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Why the composer is off, under it while `disabled`. */
  readonly disabledNote = input<string | undefined>(undefined);
  /** The Back button's name on the narrow step of a `split` panel. Give it one. */
  readonly backLabel = input<string | undefined>(undefined);

  /** A conversation was opened: its id. Not emitted when the open one is chosen again. */
  readonly conversationChange = output<string>();
  /** The composer's text changed. */
  readonly draftChange = output<string>();
  /** The reader sent a message or a suggestion: its text. */
  readonly messageSend = output<string>();
  /** The reader pressed Stop while a reply was on its way. */
  readonly stop = output<void>();

  protected readonly listActions = contentChild(UioChatPanelListActions);
  protected readonly listHeader = contentChild(UioChatPanelListHeader);
  protected readonly emptyConversations = contentChild(UioChatPanelEmptyConversations);
  protected readonly threadActions = contentChild(UioChatPanelThreadActions);
  protected readonly emptyMessages = contentChild(UioChatPanelEmptyMessages);
  protected readonly composerTools = contentChild(UioChatPanelComposerTools);
  protected readonly aside = contentChild(UioChatPanelAside);
  private readonly messageContent = contentChild(UioChatPanelMessageContent);
  private readonly messageActions = contentChild(UioChatPanelMessageActions);

  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /** The title's id, which names the panel. */
  protected readonly titleId = `block:${nextMachineId()}:title`;
  protected readonly back$ = glyph("chevron-left");
  protected readonly suggestionText = chatSuggestionText;

  /** The conversation the block opened, once one is chosen: until then, `defaultConversationId`. */
  private readonly ownId = signal<{ id: string } | null>(null);
  /** Which pane shows on the narrow step, once the reader has turned it. */
  private readonly showing = signal<BlockChatView | null>(null);
  /** The block's own draft, once typed: until then, `defaultDraft`. */
  private readonly ownDraft = signal<string | null>(null);

  protected readonly split = computed(() => this.layout() === "split");
  protected readonly below = computed(() => blockHeadingLevelBelow(this.headingLevel()));
  protected readonly openId = computed(() => {
    if (!this.split()) return null;
    const bound = this.conversationId();
    const own = this.ownId();
    const id = bound !== undefined ? bound : own ? own.id : this.defaultConversationId();
    return chatConversation(this.conversations(), id);
  });
  protected readonly view = computed(() => chatView(this.layout(), this.openId(), this.showing()));
  protected readonly text = computed(() => this.draft() ?? this.ownDraft() ?? this.defaultDraft());
  protected readonly busy = computed(() => chatBusy(this.status()));
  protected readonly promptStatus = computed(() => chatPromptStatus(this.status()));
  protected readonly threadHeading = computed(() => {
    const own = this.threadTitle();
    if (own != null) return own;
    if (!this.split()) return this.title();
    const open = this.conversations().find((conversation) => conversation.id === this.openId());
    return open?.title ?? this.title();
  });
  protected readonly logName = computed(() => chatLogLabel(this.logLabel(), this.threadHeading()));

  protected readonly conversationEntries = computed<ConversationEntry[]>(() =>
    this.conversations().map((conversation) => ({
      conversation,
      current: conversation.id === this.openId(),
      unread: conversationUnreadLabel(this.unreadCountLabel(), conversation.unread),
    })),
  );

  protected readonly messageEntries = computed<MessageEntry[]>(() => {
    const content = this.messageContent();
    const actions = this.messageActions();
    return this.messages().map((message, index) => {
      const side = chatMessageSide(message);
      return {
        message,
        side,
        author: side === "start" ? message.author : undefined,
        variant: chatBubbleVariant(message),
        context: { $implicit: message, index },
        content: content && drawsFor(content.when(), message) ? content.template : undefined,
        actions: actions && drawsFor(actions.when(), message) ? actions.template : undefined,
      };
    });
  });

  protected readonly hostClass = computed(() =>
    blockChatPanelStyles({
      layout: this.layout(),
      aside: this.split() && this.aside() != null,
    }),
  );

  protected labelledBy(): string | null {
    return blockLabelledBy(this.hostElement, this.titleId);
  }

  protected conversationClass(entry: ConversationEntry): string {
    return [
      "block-chat-panel__conversation",
      entry.current ? "block-chat-panel__conversation--current" : "",
      entry.unread !== "" ? "block-chat-panel__conversation--unread" : "",
    ]
      .filter(Boolean)
      .join(" ");
  }

  protected changeDraft(next: string): void {
    if (next === this.text()) return;
    if (this.draft() === undefined) this.ownDraft.set(next);
    this.draftChange.emit(next);
  }

  /**
   * Opens a conversation and turns the narrow step to the thread. Focus goes
   * to the thread's heading once drawn, but only while the list is hidden, so
   * the wide step keeps focus in the list.
   */
  protected choose(id: string): void {
    if (id !== this.openId()) {
      if (this.conversationId() === undefined) this.ownId.set({ id });
      this.conversationChange.emit(id);
    }
    this.showing.set("thread");
    afterNextRender(
      () => {
        const list = this.hostElement.querySelector<HTMLElement>(".block-chat-panel__list");
        const view = list?.ownerDocument.defaultView;
        if (list && view && view.getComputedStyle(list).display === "none") {
          this.hostElement.querySelector<HTMLElement>(".block-chat-panel__thread-title")?.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** Turns the narrow step back to the list, and focus to the conversation that was open. */
  protected back(): void {
    const id = this.openId();
    this.showing.set("list");
    if (id == null) return;
    afterNextRender(
      () =>
        [...this.hostElement.querySelectorAll<HTMLElement>("[data-conversation-id]")]
          .find((row) => row.getAttribute("data-conversation-id") === id)
          ?.querySelector<HTMLElement>(".block-chat-panel__conversation-button")
          ?.focus(),
      { injector: this.injector },
    );
  }
}
