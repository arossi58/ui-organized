import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import {
  MESSAGE_SCROLLER_DEFAULTS,
  messageScrollerStyles,
  type MessageScrollerPosition,
} from "@ui-organized/core";
import { createStickToBottom, type StickToBottom } from "@ui-organized/core/chat";
import { UioButton } from "../button/button.js";
import { glyph } from "../icons/glyph.js";

export type { MessageScrollerPosition };

/**
 * A chat log that keeps to the newest message while the reader is there, and
 * shows a button back to it once they've scrolled away. The behaviour is
 * core's `createStickToBottom`, as in the other three libraries.
 *
 * It never grows past a container that has a height, and scrolls instead.
 * To fill that height, or to bound it in a container without one, give it a
 * height, a max-height, or `flex: 1` in a column.
 *
 * ```html
 * <div uioMessageScroller label="Conversation" [streaming]="replying()">
 *   @for (m of messages(); track m.id) { <div uioMessage>…</div> }
 * </div>
 * ```
 */
@Component({
  selector: "div[uioMessageScroller]",
  standalone: true,
  imports: [UioButton],
  template: `
    <div
      #viewport
      class="message-scroller__viewport"
      role="region"
      [attr.aria-label]="label()"
      tabindex="0"
    >
      <div
        #content
        class="message-scroller__content"
        role="log"
        aria-relevant="additions"
        [attr.aria-busy]="streaming() ? 'true' : null"
      >
        <ng-content />
      </div>
    </div>
    <div class="message-scroller__jump" [attr.data-active]="away() ? 'true' : 'false'">
      <button uioButton intent="secondary" size="sm" [icon]="CHEVRON" (click)="jump()">
        {{ jumpLabel() }}
      </button>
    </div>
  `,
  host: { "[class]": "hostClass" },
})
export class UioMessageScroller {
  /** The scrolling region's accessible name. */
  readonly label = input<string>(MESSAGE_SCROLLER_DEFAULTS.label);
  /** A reply is still arriving: the log is `aria-busy` until it's whole. */
  readonly streaming = input(false, { transform: booleanAttribute });
  /** Follow new messages while the reader is at the newest. */
  readonly autoScroll = input(true, { transform: booleanAttribute });
  /** Where the log opens. Read once. */
  readonly defaultPosition = input<MessageScrollerPosition>("end");
  /** The button back to the newest message. */
  readonly jumpLabel = input<string>(MESSAGE_SCROLLER_DEFAULTS.jumpLabel);
  /** Emits when the log reaches its newest message, or leaves it. */
  readonly atEndChange = output<boolean>();

  private readonly viewport = viewChild.required<ElementRef<HTMLDivElement>>("viewport");
  private readonly content = viewChild.required<ElementRef<HTMLDivElement>>("content");
  private engine: StickToBottom | null = null;

  protected readonly away = signal(false);
  protected readonly CHEVRON = glyph("chevron-down");
  protected readonly hostClass = messageScrollerStyles();

  constructor() {
    // Created once: `defaultPosition` is where the log opens, not a live setting.
    afterNextRender(() => {
      let atEnd = true;
      const engine = createStickToBottom({
        viewport: this.viewport().nativeElement,
        content: this.content().nativeElement,
        follow: untracked(this.autoScroll),
        initial: untracked(this.defaultPosition),
        onChange: (state) => {
          this.away.set(state.scrollable && !state.atEnd);
          if (state.atEnd !== atEnd) {
            atEnd = state.atEnd;
            this.atEndChange.emit(atEnd);
          }
        },
      });
      atEnd = engine.state.atEnd;
      this.away.set(engine.state.scrollable && !engine.state.atEnd);
      this.engine = engine;
    });
    effect(() => {
      const follow = this.autoScroll();
      this.engine?.setFollow(follow);
    });
    inject(DestroyRef).onDestroy(() => {
      this.engine?.destroy();
      this.engine = null;
    });
  }

  protected jump(): void {
    this.engine?.scrollToEnd({ smooth: true });
    // The button hides once the log is back at its end; keep focus in the log.
    this.viewport().nativeElement.focus({ preventScroll: true });
  }
}
