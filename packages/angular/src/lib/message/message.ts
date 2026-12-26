import {
  Component,
  Directive,
  computed,
  forwardRef,
  inject,
  input,
  type Signal,
} from "@angular/core";
import { clsx } from "clsx";
import {
  MESSAGE_TEXT_CLASS,
  bubbleStyles,
  messageGroupStyles,
  messageStyles,
  type BubbleVariant,
  type MessageAlign,
} from "@ui-organized/core";

export type { BubbleVariant, MessageAlign };

/**
 * The side set by the nearest Message or MessageGroup, which the Messages and
 * Bubbles inside take. Both provide it; a Message reads its parent's with
 * `skipSelf`, since it provides its own.
 */
export abstract class UioMessageAlignSource {
  abstract readonly side: Signal<MessageAlign>;
}

/** The sender's Avatar. The element is the slot itself, drawn beside the last line. */
@Directive({
  selector: "[uioMessageAvatar]",
  standalone: true,
  host: { class: "message__avatar" },
})
export class UioMessageAvatar {}

/**
 * Above the content: the author's name and the time. The element is the slot
 * itself. Its type class is core's `MESSAGE_TEXT_CLASS.header`, written out
 * because host metadata must be a literal.
 */
@Directive({
  selector: "[uioMessageHeader]",
  standalone: true,
  host: { class: "message__header text-default-caption" },
})
export class UioMessageHeader {}

/**
 * Below the content: actions such as copy and retry, or a delivery status. The
 * element is the slot itself, with core's `MESSAGE_TEXT_CLASS.footer`.
 */
@Directive({
  selector: "[uioMessageFooter]",
  standalone: true,
  host: { class: "message__footer text-default-caption" },
})
export class UioMessageFooter {}

/** Under a Bubble, such as a row of emoji counts. The element is the slot itself. */
@Directive({
  selector: "[uioBubbleReactions]",
  standalone: true,
  host: { class: "bubble__reactions" },
})
export class UioBubbleReactions {}

/**
 * Consecutive messages from one sender. The avatar is drawn once, beside the
 * last, and the header once, above the first; the Messages inside take the
 * group's side.
 *
 * ```html
 * <div uioMessageGroup>
 *   <span uioMessageAvatar><span uioAvatar name="Vinny Rossi"></span></span>
 *   <div uioMessageHeader>Vinny</div>
 *   <div uioMessage><div uioBubble>Hi there.</div></div>
 *   <div uioMessage><div uioBubble>How can I help?</div></div>
 * </div>
 * ```
 */
@Component({
  selector: "div[uioMessageGroup]",
  standalone: true,
  template: `
    <ng-content select="[uioMessageAvatar]" />
    <div class="message-group__body">
      <ng-content select="[uioMessageHeader]" />
      <ng-content />
    </div>
  `,
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class]": "hostClass()",
  },
  providers: [{ provide: UioMessageAlignSource, useExisting: forwardRef(() => UioMessageGroup) }],
})
export class UioMessageGroup implements UioMessageAlignSource {
  /** The side every Message in the group sits on. */
  readonly align = input<MessageAlign>("start");
  readonly side = computed(() => this.align());

  protected readonly hostClass = computed(() => messageGroupStyles({ align: this.align() }));
}

/**
 * One turn in a conversation: an avatar beside a header, the content (usually
 * Bubbles) and a footer. `align="end"` is for your own messages.
 *
 * ```html
 * <div uioMessage align="end">
 *   <div uioBubble variant="brand">Where's my order?</div>
 *   <div uioMessageFooter>Read</div>
 * </div>
 * ```
 */
@Component({
  selector: "div[uioMessage]",
  standalone: true,
  template: `
    <ng-content select="[uioMessageAvatar]" />
    <div class="message__body">
      <ng-content select="[uioMessageHeader]" />
      <ng-content />
      <ng-content select="[uioMessageFooter]" />
    </div>
  `,
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class]": "hostClass()",
  },
  providers: [{ provide: UioMessageAlignSource, useExisting: forwardRef(() => UioMessage) }],
})
export class UioMessage implements UioMessageAlignSource {
  /** `start` for the other party, `end` for your own. Inside a MessageGroup it defaults to the group's. */
  readonly align = input<MessageAlign | undefined>(undefined);

  private readonly parent = inject(UioMessageAlignSource, { optional: true, skipSelf: true });
  readonly side = computed(() => this.align() ?? this.parent?.side() ?? "start");

  protected readonly hostClass = computed(() => messageStyles({ align: this.side() }));
}

/**
 * A message's text in a filled shape that points at its sender.
 *
 * ```html
 * <div uioBubble variant="brand">On its way.</div>
 * ```
 */
@Component({
  selector: "div[uioBubble]",
  standalone: true,
  template: `
    <div [class]="contentClass"><ng-content /></div>
    <ng-content select="[uioBubbleReactions]" />
  `,
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
    "[class]": "hostClass()",
  },
})
export class UioBubble {
  /**
   * `neutral` for the other party, `brand` for your own, `outline`, `ghost`
   * (unfilled, full width, for an assistant's long replies) or `error` for a
   * message that failed.
   */
  readonly variant = input<BubbleVariant>("neutral");
  /** Which way the bubble points. Defaults to the Message's side, or 'start'. */
  readonly align = input<MessageAlign | undefined>(undefined);

  private readonly source = inject(UioMessageAlignSource, { optional: true });
  protected readonly contentClass = clsx("bubble__content", MESSAGE_TEXT_CLASS.bubble);
  protected readonly hostClass = computed(() =>
    bubbleStyles({
      variant: this.variant(),
      align: this.align() ?? this.source?.side() ?? "start",
    }),
  );
}
