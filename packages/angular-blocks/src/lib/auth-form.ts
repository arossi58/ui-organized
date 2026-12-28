import {
  Component,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAlert,
  UioButton,
  UioCard,
  UioCheckbox,
  UioDivider,
  UioMeter,
} from "@ui-organized/angular";
import {
  AUTH_LABELS,
  authFields,
  authFocusFallback,
  authInitialValues,
  authLinkedField,
  authShownValues,
  authStrengthLabel,
  authStrengthTone,
  authSubmission,
  blockAuthFormStyles,
  blockFocusedIn,
  blockRestoreFocus,
  cx,
  firstInvalidAuthField,
  isAuthSecret,
  validateAuth,
  type BlockAuthLayout,
  type BlockAuthMessagesData,
  type BlockAuthMode,
  type BlockAuthStatus,
  type BlockAuthSubmission,
  type BlockPadding,
  type BlockPasswordStrengthData,
  type BlockWidth,
} from "@ui-organized/blocks-core";
import { BlockField, fieldErrors } from "./block-field";
import { blockFocusFallbackOnHost } from "./block-focus";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, UioBlockLinkButton, blockLinkSlot } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type {
  AuthField,
  AuthFooterLink,
  AuthLink,
  AuthRemember,
  AuthResend,
  BlockHeadingLevel,
} from "./types";

/** Over the heading: the product's logo. */
@Directive({ selector: "[uioAuthFormLogo]", standalone: true })
export class UioAuthFormLogo {}

/** Beside the form in the `split` layout: a picture, a quote. Ignored when `centered`. */
@Directive({ selector: "[uioAuthFormMedia]", standalone: true })
export class UioAuthFormMedia {}

/**
 * Under the form, after a divider: "Continue with Google" and the like. Kept
 * outside the form, so none of its buttons submits it.
 */
@Directive({ selector: "[uioAuthFormProviders]", standalone: true })
export class UioAuthFormProviders {}

/** Under the submit button: what signing up agrees to. */
@Directive({ selector: "[uioAuthFormTerms]", standalone: true })
export class UioAuthFormTerms {}

/** The body of the error Alert over the fields, shown while `status` is `error`. */
@Directive({ selector: "[uioAuthFormErrorMessage]", standalone: true })
export class UioAuthFormErrorMessage {}

/** The body of the success Alert that takes the form's place while `status` is `success`. */
@Directive({ selector: "[uioAuthFormSuccessMessage]", standalone: true })
export class UioAuthFormSuccessMessage {}

/**
 * A sign-in, sign-up, forgot-password, reset-password or one-time-code form,
 * as one block with a `mode`: a card in the middle of the page, or a form
 * beside a media panel.
 *
 * The block holds the values and validates them when the form submits: each
 * error shows under its field, and focus moves to the first. It hands the
 * caller the values through `(authSubmit)` only when every field is valid,
 * and signs no one in itself: the caller does, and sets `status` as its
 * request goes. A code the reader completes submits at once, unless
 * `autoSubmit` is false.
 *
 * A password or a code is never written into markup a server renders, and
 * when `status` becomes `success` the block forgets its own.
 *
 * `values` is yours when you bind it, and moves when you answer
 * `(valuesChange)`; unbound, the block keeps it, starting from
 * `defaultValues`. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does. Links render as links: give the block an
 * `ng-template[uioBlockLink]` to render them as router links.
 *
 * ```html
 * <section
 *   uioAuthForm
 *   mode="sign-in"
 *   title="Sign in"
 *   [labels]="{ email: 'Email', password: 'Password' }"
 *   submitLabel="Sign in"
 *   [fieldLink]="{ label: 'Forgot password?', href: '/forgot' }"
 *   [status]="status()"
 *   (authSubmit)="signIn($event)"
 * >
 *   <div uioAuthFormErrorMessage>That email and password do not match.</div>
 * </section>
 * ```
 */
@Component({
  selector: "[uioAuthForm]",
  standalone: true,
  imports: [
    BlockField,
    BlockHeading,
    NgTemplateOutlet,
    UioAlert,
    UioBlockLinkButton,
    UioButton,
    UioCard,
    UioCheckbox,
    UioDivider,
    UioMeter,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-auth-form__layout">
        <div class="block-auth-form__main">
          @if (split()) {
            <div class="block-auth-form__panel"><ng-container [ngTemplateOutlet]="body" /></div>
          } @else {
            <div uioCard [padding]="'none'" class="block-auth-form__panel">
              <ng-container [ngTemplateOutlet]="body" />
            </div>
          }
        </div>
        @if (split() && media()) {
          <div class="block-auth-form__media"><ng-content select="[uioAuthFormMedia]" /></div>
        }
      </div>
    </div>

    <!-- The panel's content: a Card's when centred, a plain column's when split. -->
    <ng-template #body>
      <div class="block-auth-form__header">
        @if (logo()) {
          <div class="block-auth-form__logo"><ng-content select="[uioAuthFormLogo]" /></div>
        }
        <div
          uioBlockHeading
          [size]="'lg'"
          [align]="split() ? 'start' : 'center'"
          [title]="title()"
          [description]="description()"
          [headingLevel]="headingLevel()"
          [titleId]="titleId"
        ></div>
      </div>
      @if (succeeded()) {
        <!-- A success is news, said when there is a pause. -->
        <div #result class="block-auth-form__result" role="status" tabindex="-1">
          <div uioAlert [variant]="'success'">
            <ng-content select="[uioAuthFormSuccessMessage]" />
          </div>
        </div>
      } @else {
        <form #form class="block-auth-form__form" novalidate (submit)="submit($event)">
          @if (status() === "error" && errorMessage()) {
            <div class="block-auth-form__alert">
              <div uioAlert [variant]="'error'">
                <ng-content select="[uioAuthFormErrorMessage]" />
              </div>
            </div>
          }
          <div class="block-auth-form__fields">
            @for (entry of cells(); track entry.field.name) {
              <div
                uioBlockField
                [class]="entry.className"
                [attr.data-auth-field]="entry.field.name"
                [field]="entry.field"
                [value]="current()[entry.field.name] ?? ''"
                [error]="shown()[entry.field.name]"
                [disabled]="busy()"
                (valueChange)="change(entry.field.name, $event)"
                (valueComplete)="complete(entry.field.name, $event)"
              >
                @if (entry.linked && fieldLinkEntry(); as link) {
                  <div class="block-auth-form__field-link">
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  </div>
                }
                @if (entry.strength && strength(); as meter) {
                  <div class="block-auth-form__strength" [attr.data-score]="meter.score">
                    <div
                      uioMeter
                      [value]="meter.score"
                      [max]="4"
                      [size]="'sm'"
                      [variant]="meter.tone"
                      [aria-label]="meter.label"
                    ></div>
                    <!-- The meter's name says the word already. -->
                    <p
                      class="block-auth-form__strength-label text-default-body-small"
                      aria-hidden="true"
                    >
                      {{ meter.word }}
                    </p>
                  </div>
                }
                @if (entry.resend && resendShown(); as again) {
                  <div class="block-auth-form__resend">
                    <button
                      uioButton
                      [type]="'button'"
                      [intent]="'link'"
                      [disabled]="!!again.disabled || busy()"
                      (click)="resendPress.emit()"
                    >
                      {{ again.label }}
                    </button>
                    @if (again.note != null) {
                      <p class="block-auth-form__resend-note text-default-body-small">
                        {{ again.note }}
                      </p>
                    }
                  </div>
                }
              </div>
            }
          </div>
          @if (hasRemember()) {
            <div class="block-auth-form__remember">
              <label
                uioCheckbox
                [name]="'remember'"
                [label]="remember()!.label"
                [checked]="remembered()"
                [disabled]="busy()"
                (checkedChange)="ownRemembered.set($event)"
              ></label>
            </div>
          }
          <div class="block-auth-form__submit">
            <button uioButton [type]="'submit'" [loading]="busy()">{{ submitLabel() }}</button>
          </div>
          @if (terms()) {
            <div class="block-auth-form__terms text-default-body-small">
              <ng-content select="[uioAuthFormTerms]" />
            </div>
          }
        </form>
        @if (providers()) {
          <div class="block-auth-form__providers">
            @if (providersLabel() != null) {
              <div uioDivider labelled>{{ providersLabel() }}</div>
            } @else {
              <div uioDivider></div>
            }
            <div class="block-auth-form__providers-list">
              <ng-content select="[uioAuthFormProviders]" />
            </div>
          </div>
        }
      }
      @if (footerLinkEntry(); as footer) {
        <p class="block-auth-form__footer text-default-body-medium">
          @if (footer.text != null) {
            <span class="block-auth-form__footer-text">{{ footer.text }}</span>
          }
          <ng-container
            [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
            [ngTemplateOutletContext]="{ $implicit: footer.entry.link }"
            [ngTemplateOutletInjector]="footer.entry.injector"
          />
        </p>
      }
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
export class UioAuthForm extends TitledBlockSection {
  /** Which form: `sign-in`, `sign-up`, `forgot-password`, `reset-password` or `verify`. */
  readonly mode = input.required<BlockAuthMode>();
  /**
   * `centered` is a card in the middle of the page; `split` is the form beside
   * the media slot. Defaults to `centered`.
   */
  readonly layout = input<BlockAuthLayout>("centered");
  /** The form's title, an `<h1>` unless `headingLevel` says otherwise. */
  readonly title = input.required<string>();
  /** A sentence under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 1: the form is usually the page. */
  readonly headingLevel = input<BlockHeadingLevel>(1);
  /**
   * The fields, in order. Defaults to the mode's own (`authDefaultFields`),
   * which take their labels from `labels`. A name used twice is drawn once.
   */
  readonly fields = input<readonly AuthField[] | undefined>(undefined);
  /** Each field's label, by name, laid over the fields' own. The mode's own fields need them. */
  readonly labels = input<Record<string, string> | undefined>(undefined);
  /**
   * The values, by field name. Bound, they are yours, and move when you answer
   * `(valuesChange)`; unbound, the block keeps them.
   */
  readonly values = input<Record<string, string> | undefined>(undefined);
  /** The values at first while `values` is unset. A password's or a code's is ignored. */
  readonly defaultValues = input<Record<string, string> | undefined>(undefined);
  /**
   * Errors of your own, by field name, such as a server's. Each shows under
   * its field, over the block's own, until that field changes.
   */
  readonly errors = input<Record<string, string> | undefined>(undefined);
  /** The words of the block's own errors. Defaults to `AUTH_MESSAGES`. */
  readonly messages = input<BlockAuthMessagesData | undefined>(undefined);
  /** A "Remember me" box under a sign-in's fields. Ignored by every other mode. */
  readonly remember = input<AuthRemember | undefined>(undefined);
  /** A link beside the first password's label, such as "Forgot password?". */
  readonly fieldLink = input<AuthLink | undefined>(undefined);
  /** A line at the foot of the panel: a sentence and its link. */
  readonly footerLink = input<AuthFooterLink | undefined>(undefined);
  /** The word on the divider over the providers slot, such as "or". */
  readonly providersLabel = input<string | undefined>(undefined);
  /**
   * How strong the password is, which you work out: a meter under the field
   * that asks for it (`strength`), as the sign-up password does.
   */
  readonly passwordStrength = input<BlockPasswordStrengthData | undefined>(undefined);
  /** The meter's accessible name. `{label}` is the strength's word. Defaults to "Password strength: {label}". */
  readonly strengthLabel = input<string>(AUTH_LABELS.strength);
  /** The submit button's text. */
  readonly submitLabel = input.required<string>();
  /**
   * Where the request is, which you set: `idle`, `submitting` (everything
   * disabled, the button busy), `error` or `success`. Defaults to `idle`.
   */
  readonly status = input<BlockAuthStatus>("idle");
  /** Whether a code the reader completes submits the form at once. Defaults to true. */
  readonly autoSubmit = input(true, { transform: booleanAttribute });
  /** A `verify` form's "Resend code" button under the code. Pressing it emits `(resend)`. */
  readonly resend = input<AuthResend | undefined>(undefined);
  /** The media panel's side in the `split` layout. Defaults to `end`. */
  readonly mediaPosition = input<"start" | "end">("end");
  /** Whether the block fills the height it is given, such as the viewport. Defaults to false. */
  readonly fill = input(false, { transform: booleanAttribute });
  /** The space above and below. Defaults to `none`: the page around it has its own. */
  override readonly padding = input<BlockPadding>("none");
  /** The widest the inner column gets. Defaults to `full`. */
  override readonly width = input<BlockWidth>("full");

  /** The values, whenever the reader changes one. */
  readonly valuesChange = output<Record<string, string>>();
  /** Every field is valid and the form was submitted: the mode, the values and the remember box. */
  readonly authSubmit = output<BlockAuthSubmission>();
  /** The resend button was pressed. */
  readonly resendPress = output<void>({ alias: "resend" });

  protected readonly logo = contentChild(UioAuthFormLogo);
  protected readonly media = contentChild(UioAuthFormMedia);
  protected readonly providers = contentChild(UioAuthFormProviders);
  protected readonly terms = contentChild(UioAuthFormTerms);
  protected readonly errorMessage = contentChild(UioAuthFormErrorMessage);
  protected readonly successMessage = contentChild(UioAuthFormSuccessMessage);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly formElement = viewChild<unknown, ElementRef<HTMLFormElement>>("form", {
    read: ElementRef,
  });
  private readonly result = viewChild<unknown, ElementRef<HTMLElement>>("result", {
    read: ElementRef,
  });
  private readonly fieldControls = viewChildren(BlockField);
  private readonly injector = inject(Injector);

  protected readonly split = computed(() => this.layout() === "split");
  protected readonly busy = computed(() => this.status() === "submitting");

  private readonly shownFields = computed(
    () => authFields(this.mode(), this.fields(), this.labels()) as AuthField[],
  );
  private readonly linked = computed(() =>
    this.fieldLink() != null ? authLinkedField(this.shownFields()) : null,
  );
  private readonly codeField = computed(
    () => this.shownFields().find((field) => field.type === "code")?.name ?? null,
  );
  /** Each field's cell, and what it holds beside the control. */
  protected readonly cells = computed(() => {
    const linked = this.linked();
    const code = this.mode() === "verify" ? this.codeField() : null;
    return this.shownFields().map((field) => ({
      field,
      className: cx(
        "block-auth-form__field",
        `block-auth-form__field--${field.type ?? "text"}`,
        field.name === linked && "block-auth-form__field--linked",
      ),
      linked: field.name === linked,
      strength: field.type === "password" && field.strength === true,
      resend: field.name === code,
    }));
  });

  // Each kept across changes, so a link whose own click swaps it (the footer's
  // "Sign up" for "Sign in") keeps its element and focus: see blockLinkSlot.
  protected readonly fieldLinkEntry = blockLinkSlot(() => this.fieldLink(), this.injector, {
    intent: "link",
  });
  private readonly footerEntry = blockLinkSlot(() => this.footerLink()?.link, this.injector, {
    intent: "link",
  });
  protected readonly footerLinkEntry = computed(() => {
    const entry = this.footerEntry();
    return entry ? { text: this.footerLink()?.text, entry } : undefined;
  });
  protected readonly strength = computed(() => {
    const strength = this.passwordStrength();
    return strength
      ? {
          score: strength.score,
          word: strength.label,
          tone: authStrengthTone(strength.score),
          label: authStrengthLabel(strength, this.strengthLabel()),
        }
      : undefined;
  });
  protected readonly resendShown = computed(() =>
    this.mode() === "verify" ? this.resend() : undefined,
  );

  /** A password or a code is shown only once mounted: a server's markup holds neither. */
  private readonly mounted = signal(false);
  /** The block's own values, once the reader has changed one. */
  private readonly ownValues = signal<Record<string, string> | undefined>(undefined);
  /** Every field has a value, whatever the caller's record holds. */
  protected readonly current = computed(() => {
    const fields = this.shownFields();
    const values = this.values();
    return values !== undefined
      ? authShownValues(fields, values, this.mounted())
      : authShownValues(
          fields,
          this.ownValues() ?? authInitialValues(fields, this.defaultValues()),
          true,
        );
  });

  protected readonly hasRemember = computed(
    () => this.mode() === "sign-in" && this.remember() != null,
  );
  protected readonly ownRemembered = signal<boolean | undefined>(undefined);
  protected readonly remembered = computed(
    () => this.ownRemembered() ?? this.remember()?.defaultChecked ?? false,
  );

  private readonly errorState = fieldErrors(this.errors);
  protected readonly shown = this.errorState.shown;

  protected readonly succeeded = computed(
    () => this.status() === "success" && this.successMessage() != null,
  );

  /**
   * The fields the reader has changed: a code that arrives complete from the
   * caller is not the reader finishing it, and submits nothing.
   */
  private readonly touched = new Set<string>();
  private lastStatus: BlockAuthStatus | null = null;
  /**
   * The field that had focus when the form was handed over. Every field is
   * disabled while the caller's request runs, which drops focus on the page,
   * so it gets focus back once the request is done (see the constructor).
   */
  private sentFrom: HTMLElement | null = null;

  constructor() {
    super();
    afterNextRender(() => this.mounted.set(true));
    // The caller disables "Send a new code" while its wait runs, with focus
    // still on it: focus goes to the code's first box.
    blockFocusFallbackOnHost(authFocusFallback);

    // When the caller says it worked: the form's own passwords and codes
    // forgotten, and focus on the message that says so. An error keeps what
    // was typed, and once the request is done any other way, focus the
    // disabled fields dropped on the page goes back to the field the form was
    // sent from. A form that mounts already signed in does neither.
    afterRenderEffect(() => {
      const status = this.status();
      const result = this.result()?.nativeElement;
      untracked(() => {
        const last = this.lastStatus;
        if (last === status) return;
        this.lastStatus = status;
        const from = this.sentFrom;
        if (status !== "submitting") this.sentFrom = null;
        if (last === null) return;
        if (status !== "success") {
          if (last === "submitting") blockRestoreFocus(from);
          return;
        }
        this.forget();
        result?.focus();
      });
    });
  }

  private forget(): void {
    const fields = this.shownFields();
    const next = { ...(this.ownValues() ?? authInitialValues(fields, this.defaultValues())) };
    for (const field of fields) if (isAuthSecret(field)) next[field.name] = "";
    this.ownValues.set(next);
    this.touched.clear();
  }

  protected change(name: string, value: string): void {
    const current = this.current();
    if (current[name] !== value) {
      this.touched.add(name);
      const next = { ...current, [name]: value };
      if (this.values() === undefined) this.ownValues.set(next);
      this.valuesChange.emit(next);
      this.errorState.answer(name);
    }
    // The library's controls keep what was typed. Where the values are the
    // caller's and didn't follow, put each back on what the block holds.
    if (this.values() === undefined) return;
    afterNextRender(
      () => {
        for (const field of this.fieldControls()) field.hold();
      },
      { injector: this.injector },
    );
  }

  /** A code's every box is filled: submit it, if the reader filled it. */
  protected complete(name: string, value: string): void {
    // The value the block holds may not have caught up with the last box yet,
    // so the finished code is passed in.
    if (this.autoSubmit() && this.touched.has(name))
      this.send({ ...this.current(), [name]: value });
  }

  private focusField(name: string): void {
    const cell = [
      ...(this.formElement()?.nativeElement.querySelectorAll<HTMLElement>("[data-auth-field]") ??
        []),
    ].find((element) => element.dataset["authField"] === name);
    cell?.querySelector<HTMLElement>(".field__control, .pin-input__cell")?.focus();
  }

  /** Validate `now`, and hand it over if nothing is wrong. */
  private send(now: Record<string, string>): void {
    if (this.busy()) return;
    const fields = this.shownFields();
    const found = validateAuth(fields, now, this.messages());
    this.errorState.setOwn(found);
    const first = firstInvalidAuthField(fields, found);
    if (first != null) {
      this.focusField(first);
      return;
    }
    this.sentFrom = blockFocusedIn(this.formElement()?.nativeElement) as HTMLElement | null;
    this.authSubmit.emit(
      authSubmission(this.mode(), fields, now, this.hasRemember() ? this.remembered() : undefined),
    );
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.send(this.current());
  }

  protected override blockClass(): string {
    return blockAuthFormStyles({
      layout: this.layout(),
      mode: this.mode(),
      mediaPosition: this.mediaPosition(),
      fill: this.fill(),
    });
  }
}
