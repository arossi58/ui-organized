import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  HostPresence,
  UioCard,
  UioDialog,
  UioDialogDescription,
  UioDialogTitle,
  UioDialogTrigger,
  UioFeaturedIcon,
  UioSectionHeaderActions,
} from "@ui-organized/angular";
import {
  blockContactStyles,
  contactAlign,
  contactMethodKey,
  cx,
  type BlockAlign,
  type BlockContactLayout,
  type BlockContactMessagesData,
  type BlockContactStatus,
  type BlockContactSubmission,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkEntries,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import { ContactForm } from "./contact-form";
import type { BlockHeadingLevel, ContactField, ContactMethod, ContactTopics } from "./types";

/** Contact's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioContactActions]", standalone: true })
export class UioContactActions {}

/** `split` only: beside the form, under the methods, such as a photo or a map. */
@Directive({ selector: "[uioContactMedia]", standalone: true })
export class UioContactMedia {}

/** Between the fields and the button: a captcha widget. In Contact or ContactDialog. */
@Directive({ selector: "[uioContactCaptcha]", standalone: true })
export class UioContactCaptcha {}

/** Under the button, such as a privacy line with a link. In Contact or ContactDialog. */
@Directive({ selector: "[uioContactNote]", standalone: true })
export class UioContactNote {}

/** The success Alert's message. In Contact or ContactDialog. */
@Directive({ selector: "[uioContactSuccessMessage]", standalone: true })
export class UioContactSuccessMessage {}

/** The error Alert's message. In Contact or ContactDialog. */
@Directive({ selector: "[uioContactErrorMessage]", standalone: true })
export class UioContactErrorMessage {}

/** A method, with what the template needs worked out once. */
interface MethodEntry {
  key: string;
  method: ContactMethod;
  action: BlockLinkEntry | undefined;
}

/**
 * A contact form with the other ways to get in touch: beside it, under it, or
 * as a row of cards over it.
 *
 * The block holds the form's values and validates them when it submits: each
 * error shows under its field, and focus moves to the first. It emits
 * `contactSubmit` only when every field is valid, and sends nothing itself:
 * the caller does, and sets `status` as it goes. The title names the section,
 * unless `aria-label` or `aria-labelledby` on the host does.
 *
 * `topic` is yours when you bind it (`[(topic)]`, or `[topic]` with
 * `(topicChange)`): unbound, the block keeps it, starting from
 * `defaultTopic`, and puts it back there after a success. Method links render
 * as links: give the block an `ng-template[uioBlockLink]` to render them as
 * router links.
 *
 * ```html
 * <section
 *   uioContact
 *   title="Talk to the team"
 *   [fields]="fields"
 *   submitLabel="Send message"
 *   [status]="status()"
 *   successTitle="Message sent"
 *   (contactSubmit)="send($event)"
 * >
 *   <p uioContactNote>We never share your address.</p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioContact]",
  standalone: true,
  imports: [
    BlockHeading,
    ContactForm,
    NgTemplateOutlet,
    UioBlockLinkButton,
    UioCard,
    UioFeaturedIcon,
    UioSectionHeaderActions,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-contact__layout">
        @if (title() != null || (split() && (entries().length > 0 || media()))) {
          <div class="block-contact__intro">
            @if (title() != null) {
              <div
                uioBlockHeading
                [size]="'lg'"
                [align]="resolvedAlign()"
                [eyebrow]="eyebrow()"
                [title]="title()!"
                [description]="description()"
                [headingLevel]="headingLevel()"
                [titleId]="titleId"
              >
                @if (actions()) {
                  <div uioSectionHeaderActions><ng-content select="[uioContactActions]" /></div>
                }
              </div>
            }
            @if (split()) {
              <ng-container [ngTemplateOutlet]="list" />
              @if (media()) {
                <div class="block-contact__media"><ng-content select="[uioContactMedia]" /></div>
              }
            }
          </div>
        }
        @if (layout() === "cards") {
          <ng-container [ngTemplateOutlet]="list" />
        }
        @if (fields().length > 0) {
          <div class="block-contact__panel">
            <form
              uioContactForm
              [fields]="fields()"
              [topics]="topics()"
              [topic]="topic()"
              [defaultTopic]="defaultTopic()"
              (topicChange)="topicChange.emit($event)"
              [status]="status()"
              [successTitle]="successTitle()"
              [successMessage]="successMessage() ? successSlot : undefined"
              [errorTitle]="errorTitle()"
              [errorMessage]="errorMessage() ? errorSlot : undefined"
              (contactSubmit)="contactSubmit.emit($event)"
              [errors]="errors()"
              [messages]="messages()"
              [honeypot]="honeypot()"
              [captcha]="captcha() ? captchaSlot : undefined"
              [note]="note() ? noteSlot : undefined"
              [submitLabel]="submitLabel()"
            ></form>
          </div>
        }
        @if (layout() === "stacked") {
          <ng-container [ngTemplateOutlet]="list" />
        }
      </div>
    </div>

    <!-- The form draws these where they go: each is the caller's element. -->
    <ng-template #successSlot><ng-content select="[uioContactSuccessMessage]" /></ng-template>
    <ng-template #errorSlot><ng-content select="[uioContactErrorMessage]" /></ng-template>
    <ng-template #captchaSlot><ng-content select="[uioContactCaptcha]" /></ng-template>
    <ng-template #noteSlot><ng-content select="[uioContactNote]" /></ng-template>

    <!-- The methods: in the intro, over the form or under it, by layout. -->
    <ng-template #list>
      @if (entries().length > 0) {
        <ul class="block-contact__methods">
          @for (entry of entries(); track entry.key) {
            <li class="block-contact__method">
              @if (layout() === "cards") {
                <div uioCard [padding]="'none'" class="block-contact__card">
                  <ng-container
                    [ngTemplateOutlet]="parts"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                </div>
              } @else {
                <ng-container
                  [ngTemplateOutlet]="parts"
                  [ngTemplateOutletContext]="{ $implicit: entry }"
                />
              }
            </li>
          }
        </ul>
      }
    </ng-template>

    <!-- One way to get in touch: its icon, what it is, a line about it, and the link itself. -->
    <ng-template #parts let-entry>
      @if (entry.method.icon != null) {
        <span
          uioFeaturedIcon
          class="block-contact__method-icon"
          [icon]="entry.method.icon"
          [size]="layout() === 'cards' ? 'lg' : 'md'"
        ></span>
      }
      <div class="block-contact__method-text">
        @switch (methodLevel()) {
          @case (1) {
            <h1 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h1>
          }
          @case (2) {
            <h2 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h2>
          }
          @case (4) {
            <h4 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h4>
          }
          @case (5) {
            <h5 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h5>
          }
          @case (6) {
            <h6 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h6>
          }
          @default {
            <h3 class="block-contact__method-title text-strong-body-large">
              {{ entry.method.title }}
            </h3>
          }
        }
        @if (entry.method.description != null) {
          <p class="block-contact__method-description text-default-body-medium">
            {{ entry.method.description }}
          </p>
        }
        @if (entry.action; as link) {
          <div class="block-contact__method-action">
            <ng-container
              [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
              [ngTemplateOutletContext]="{ $implicit: link.link }"
              [ngTemplateOutletInjector]="link.injector"
            />
          </div>
        }
      </div>
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>
  `,
})
export class UioContact extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Contact". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a method's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each method's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /**
   * `split` sets the heading, the methods and the media beside the form from
   * the `md` breakpoint. `stacked` is one column: heading, form, then the
   * methods in a row. `cards` puts the methods in a row of Cards over the
   * form. Defaults to `split`.
   */
  readonly layout = input<BlockContactLayout>("split");
  /**
   * Whether the heading centres or starts at the edge. Defaults to `start` for
   * `split`, and `center` for `stacked` and `cards`.
   */
  readonly align = input<BlockAlign | undefined>(undefined);
  /**
   * The form's fields, in order. The block holds their values, validates them
   * when the form submits, and shows each error under its field. None means
   * no form, which suits `cards`.
   */
  readonly fields = input<readonly ContactField[]>([]);
  /** A question above the fields that sorts the message, such as "What is this about?". */
  readonly topics = input<ContactTopics | undefined>(undefined);
  /**
   * The chosen topic's value. Bound, it is yours, and moves when you move it
   * (`[(topic)]` does); unbound, the block keeps it.
   */
  readonly topic = input<string | undefined>(undefined);
  /** The topic chosen at first while `topic` is unset. Defaults to the first option. */
  readonly defaultTopic = input<string | undefined>(undefined);
  /** The other ways to get in touch. */
  readonly methods = input<readonly ContactMethod[] | undefined>(undefined);
  /** The submit button's text. Required when there are fields. */
  readonly submitLabel = input<string | undefined>(undefined);
  /**
   * Where the form is in sending, which the caller sets. `submitting` disables
   * the form and shows the button loading. `success` shows the success Alert,
   * resets the form and moves focus to the Alert. `error` shows the error
   * Alert and keeps what was typed. Defaults to `idle`.
   */
  readonly status = input<BlockContactStatus>("idle");
  /** The success Alert's title. The Alert shows when it has a title or a message. */
  readonly successTitle = input<string | undefined>(undefined);
  /** The error Alert's title. The Alert shows when it has a title or a message. */
  readonly errorTitle = input<string | undefined>(undefined);
  /**
   * Errors from the caller, such as a server's, by field name. They show under
   * their fields until the field changes; the block's own win for the same field.
   */
  readonly errors = input<Record<string, string> | undefined>(undefined);
  /**
   * The block's own validation messages. Defaults to "This field is required."
   * and "Enter a valid email address."
   */
  readonly messages = input<BlockContactMessagesData | undefined>(undefined);
  /**
   * A field name. When set, the form holds a hidden field by that name that no
   * person can reach, and reports whether it was filled as the submission's
   * `trapped`. The block never drops a submission itself.
   */
  readonly honeypot = input<string | undefined>(undefined);

  /** A topic was chosen: its value. Not emitted when the chosen topic is pressed again. */
  readonly topicChange = output<string>();
  /**
   * The form submitted with every field valid: the trimmed values. Sending
   * them is the caller's: set `status` as it goes.
   */
  readonly contactSubmit = output<BlockContactSubmission>();

  protected readonly actions = contentChild(UioContactActions);
  protected readonly media = contentChild(UioContactMedia);
  protected readonly captcha = contentChild(UioContactCaptcha);
  protected readonly note = contentChild(UioContactNote);
  protected readonly successMessage = contentChild(UioContactSuccessMessage);
  protected readonly errorMessage = contentChild(UioContactErrorMessage);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  protected readonly split = computed(() => this.layout() === "split");
  protected readonly resolvedAlign = computed(() => contactAlign(this.layout(), this.align()));
  /** One level under the section's title, or the section's own level without one. */
  protected readonly methodLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );

  protected readonly entries = computed<MethodEntry[]>(() =>
    (this.methods() ?? []).map((method) => ({
      key: contactMethodKey(method),
      method,
      action: method.action
        ? blockLinkEntries([method.action], this.injector, { intent: "link" })[0]
        : undefined,
    })),
  );

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockContactStyles({ layout: this.layout(), align: this.resolvedAlign() });
  }
}

/**
 * Contact's form in a dialog, opened by the caller's own trigger.
 *
 * The dialog is the library's, so its trigger is too, named the library's way:
 * a button with `uioContactDialogTrigger` pointing at this element's template
 * reference. The element itself leaves the page, as `uio-dialog` does. The
 * dialog is named by its title, and its form is only rendered while open, so
 * each opening starts a fresh one. It never closes itself: when a submission
 * succeeds the caller decides whether to close it or leave the message up.
 *
 * `open` is two-way: unbound, the block keeps it, starting from
 * `defaultOpen`; `[(open)]` keeps it in yours.
 *
 * ```html
 * <button uioButton intent="secondary" [uioContactDialogTrigger]="sales">Contact sales</button>
 * <uio-contact-dialog
 *   #sales="uioContactDialog"
 *   title="Contact sales"
 *   [fields]="fields"
 *   submitLabel="Send message"
 *   (contactSubmit)="send($event)"
 * />
 * ```
 */
@Component({
  selector: "uio-contact-dialog",
  standalone: true,
  exportAs: "uioContactDialog",
  providers: [HostPresence],
  imports: [ContactForm, UioDialog, UioDialogDescription, UioDialogTitle],
  template: `
    <uio-dialog
      [open]="isOpen()"
      (openChange)="open.set($event)"
      [size]="'md'"
      [contentClass]="popupClass()"
    >
      <!-- Only while open, so every opening is a fresh form. -->
      @if (isOpen()) {
        <div class="block-contact-dialog__header">
          <h2 uioDialogTitle>{{ title() }}</h2>
          @if (description() != null) {
            <div uioDialogDescription>{{ description() }}</div>
          }
        </div>
        <form
          uioContactForm
          [fields]="fields()"
          [topics]="topics()"
          [topic]="topic()"
          [defaultTopic]="defaultTopic()"
          (topicChange)="topicChange.emit($event)"
          [status]="status()"
          [successTitle]="successTitle()"
          [successMessage]="successMessage() ? successSlot : undefined"
          [errorTitle]="errorTitle()"
          [errorMessage]="errorMessage() ? errorSlot : undefined"
          (contactSubmit)="contactSubmit.emit($event)"
          [errors]="errors()"
          [messages]="messages()"
          [honeypot]="honeypot()"
          [captcha]="captcha() ? captchaSlot : undefined"
          [note]="note() ? noteSlot : undefined"
          [submitLabel]="submitLabel()"
        ></form>
      }
    </uio-dialog>

    <ng-template #successSlot><ng-content select="[uioContactSuccessMessage]" /></ng-template>
    <ng-template #errorSlot><ng-content select="[uioContactErrorMessage]" /></ng-template>
    <ng-template #captchaSlot><ng-content select="[uioContactCaptcha]" /></ng-template>
    <ng-template #noteSlot><ng-content select="[uioContactNote]" /></ng-template>
  `,
  host: {
    "[attr.title]": "null",
  },
})
export class UioContactDialog {
  /**
   * Whether the dialog is open. Two-way: unbound, the block keeps it, starting
   * from `defaultOpen`; `[(open)]` keeps it in yours. It never closes itself
   * after a submission: close it when `status` is `success`, or leave the
   * success Alert up.
   */
  readonly open = model<boolean | undefined>(undefined);
  /** Whether it starts open while `open` is unset. Defaults to false. */
  readonly defaultOpen = input(false);
  /** The dialog's heading, and its accessible name. */
  readonly title = input.required<string>();
  /** A sentence under the title. */
  readonly description = input<string | undefined>(undefined);
  /** Added to the dialog's popup, after `block-contact-dialog`. */
  readonly contentClass = input<string | undefined>(undefined);
  /** The form's fields, in order. See `UioContact`. */
  readonly fields = input<readonly ContactField[]>([]);
  /** A question above the fields that sorts the message. */
  readonly topics = input<ContactTopics | undefined>(undefined);
  /** The chosen topic's value. Bound, it is yours; unbound, the block keeps it. */
  readonly topic = input<string | undefined>(undefined);
  /** The topic chosen at first while `topic` is unset. Defaults to the first option. */
  readonly defaultTopic = input<string | undefined>(undefined);
  /** The submit button's text. */
  readonly submitLabel = input.required<string>();
  /** Where the form is in sending, which the caller sets. Defaults to `idle`. */
  readonly status = input<BlockContactStatus>("idle");
  /** The success Alert's title. The Alert shows when it has a title or a message. */
  readonly successTitle = input<string | undefined>(undefined);
  /** The error Alert's title. The Alert shows when it has a title or a message. */
  readonly errorTitle = input<string | undefined>(undefined);
  /** Errors from the caller, such as a server's, by field name. */
  readonly errors = input<Record<string, string> | undefined>(undefined);
  /** The block's own validation messages. */
  readonly messages = input<BlockContactMessagesData | undefined>(undefined);
  /** A field name for a hidden field no person can reach, reported as the submission's `trapped`. */
  readonly honeypot = input<string | undefined>(undefined);

  /** A topic was chosen: its value. */
  readonly topicChange = output<string>();
  /** The form submitted with every field valid: the trimmed values. */
  readonly contactSubmit = output<BlockContactSubmission>();

  protected readonly captcha = contentChild(UioContactCaptcha);
  protected readonly note = contentChild(UioContactNote);
  protected readonly successMessage = contentChild(UioContactSuccessMessage);
  protected readonly errorMessage = contentChild(UioContactErrorMessage);

  /** The library Dialog this renders, for `uioContactDialogTrigger`. */
  readonly dialog = viewChild.required(UioDialog);

  protected readonly isOpen = computed(() => this.open() ?? this.defaultOpen());
  protected readonly popupClass = computed(() => cx("block-contact-dialog", this.contentClass()));

  constructor() {
    // Everything this renders is in the Dialog's own layer, so the element
    // the caller wrote would be an empty box in their layout: it leaves the
    // page, as `uio-dialog` itself does.
    const presence = inject(HostPresence);
    effect(() => presence.hide());
  }
}

/**
 * Makes a button the trigger of a ContactDialog: the library's
 * `uioDialogTrigger`, pointed at the Dialog the block renders. Put it on the
 * button, beside `uioButton`.
 *
 * ```html
 * <button uioButton [uioContactDialogTrigger]="sales">Contact sales</button>
 * <uio-contact-dialog #sales="uioContactDialog" … />
 * ```
 */
@Directive({
  selector: "button[uioContactDialogTrigger]",
  standalone: true,
  hostDirectives: [UioDialogTrigger],
})
export class UioContactDialogTrigger {
  /** The ContactDialog this button opens. */
  readonly contactDialog = input.required<UioContactDialog>({ alias: "uioContactDialogTrigger" });

  constructor() {
    const trigger = inject(UioDialogTrigger);
    effect(() => (trigger.dialog = this.contactDialog().dialog()));
  }
}
