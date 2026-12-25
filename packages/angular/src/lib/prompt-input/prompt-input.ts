import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Input,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import {
  PROMPT_INPUT_DEFAULTS,
  canSubmitPrompt,
  isPromptBusy,
  isPromptSubmitKey,
  pressFocusesPrompt,
  promptInputStyles,
  type PromptInputStatus,
} from "@ui-organized/core";
import { autosize, type Autosize } from "@ui-organized/core/chat";
import { trackFocusModality } from "@ui-organized/core/focus-modality";
import { UioButton } from "../button/button.js";
import { glyph } from "../icons/glyph.js";

export type { PromptInputStatus };

/** Above the textarea: files waiting to be sent, usually Attachments. The element is the slot itself. */
@Directive({
  selector: "[uioPromptInputAttachments]",
  standalone: true,
  host: { class: "prompt-input__attachments" },
})
export class UioPromptInputAttachments {}

/** Beside the send button, at the start: buttons such as attach or a model picker. The element is the slot itself. */
@Directive({
  selector: "[uioPromptInputTools]",
  standalone: true,
  host: { class: "prompt-input__tools" },
})
export class UioPromptInputTools {}

/**
 * The submit button's `aria-disabled`, from the first render.
 *
 * `UioButton` binds `aria-disabled` on its own host, for `loading`, and a
 * template binding of the same attribute loses to it on the first render. A
 * component's host bindings run before its directives', so this one's runs
 * last and wins; the button's never changes here, so never rewrites it. That
 * puts the attribute in a server render too, as React's is. Internal.
 */
@Directive({
  selector: "button[uioPromptInputSubmit]",
  standalone: true,
  host: { "[attr.aria-disabled]": "uioPromptInputSubmit ? 'true' : null" },
})
export class UioPromptInputSubmit {
  /** A decorator input, so it binds under JIT too. */
  @Input() uioPromptInputSubmit = false;
}

/**
 * A chat composer. The textarea grows with its text; Enter sends and
 * Shift+Enter adds a line; while a reply is on its way the send button stops
 * it. The behaviour is core's, as in the other three libraries.
 *
 * The send event is `(submitted)`, not `(submit)`, which is the form's own
 * native event and would fire too.
 *
 * ```html
 * <form uioPromptInput [(value)]="draft" [status]="status()" (submitted)="send($event)" (stop)="abort()">
 *   <div uioPromptInputTools><button uioButton intent="ghost" size="sm" icon="paperclip" aria-label="Attach"></button></div>
 * </form>
 * ```
 *
 * A form control too: `[formControl]` and `formControlName` work as on any
 * other. `[(ngModel)]` needs `[ngModelOptions]="{ standalone: true }"`,
 * because the host is itself a `<form>`: `FormsModule` puts an `NgForm` on it,
 * and an `ngModel` inside an `NgForm` otherwise asks for a `name`.
 */
@Component({
  selector: "form[uioPromptInput]",
  standalone: true,
  imports: [UioButton, UioPromptInputSubmit],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioPromptInput), multi: true },
  ],
  template: `
    <ng-content select="[uioPromptInputAttachments]" />
    <textarea
      #textarea
      class="prompt-input__textarea"
      [attr.aria-label]="label()"
      [attr.placeholder]="placeholder() ?? null"
      [attr.name]="name() ?? null"
      rows="1"
      enterkeyhint="send"
      [disabled]="isDisabled()"
      [value]="value()"
      (input)="setValue(textarea.value)"
      (keydown)="keydown($event)"
      (blur)="onTouched()"
    ></textarea>
    <div class="prompt-input__footer">
      <ng-content select="[uioPromptInputTools]" />
      <!-- One button that changes role, so focus stays on it when sending turns it into Stop. -->
      <button
        uioButton
        [uioPromptInputSubmit]="empty()"
        class="prompt-input__submit"
        [type]="busy() ? 'button' : 'submit'"
        size="sm"
        [icon]="busy() ? STOP : SEND"
        [attr.aria-label]="busy() ? stopLabel() : submitLabel()"
        [disabled]="isDisabled()"
        [attr.data-disabled]="empty() ? 'true' : null"
        (click)="buttonClick()"
      ></button>
    </div>
  `,
  host: {
    "[class]": "hostClass",
    "[attr.data-status]": "status()",
    "[attr.data-disabled]": "isDisabled() ? 'true' : null",
    "[style.--prompt-input-max-rows]": "maxRows() ?? null",
    "(submit)": "formSubmit($event)",
    "(mousedown)": "mousedown($event)",
  },
})
export class UioPromptInput implements ControlValueAccessor {
  /** The text, two-way: `[(value)]`. Emits `''` once a message is sent. */
  readonly value = model("");
  /**
   * Where the conversation is: `ready`, a message `submitted`, a reply
   * `streaming`, or an `error`. While `submitted` or `streaming`, the send
   * button is Stop and Enter does nothing.
   */
  readonly status = input<PromptInputStatus>("ready");
  /** The textarea's accessible name. Bound to `undefined` it keeps the default, as an omitted prop does in the other three libraries. */
  readonly label = input(PROMPT_INPUT_DEFAULTS.label, {
    transform: (label: string | undefined) => label ?? PROMPT_INPUT_DEFAULTS.label,
  });
  readonly placeholder = input<string | undefined>(undefined);
  /** The textarea's `name`, for a form that reads it. */
  readonly name = input<string | undefined>(undefined);
  /** How many lines the textarea grows to before it scrolls. 8 by default. */
  readonly maxRows = input<number | undefined, unknown>(undefined, { transform: optionalNumber });
  /** The send button's accessible name. Bound to `undefined` it is still the default. */
  readonly submitLabel = input(PROMPT_INPUT_DEFAULTS.submitLabel, {
    transform: (label: string | undefined) => label ?? PROMPT_INPUT_DEFAULTS.submitLabel,
  });
  /** The stop button's accessible name. Bound to `undefined` it is still "Stop", as Tag's `removeLabel` is "Remove". */
  readonly stopLabel = input(PROMPT_INPUT_DEFAULTS.stopLabel, {
    transform: (label: string | undefined) => label ?? PROMPT_INPUT_DEFAULTS.stopLabel,
  });
  readonly disabledInput = input(false, { alias: "disabled", transform: booleanAttribute });
  private readonly formDisabled = signal(false);
  /** The `disabled` input, or a form that disabled the control. */
  protected readonly isDisabled = computed(() => this.disabledInput() || this.formDisabled());
  /** Emits the text when the reader sends it, by Enter or the send button. Blank text is never sent. */
  readonly submitted = output<string>();
  /** Emits when the reader presses Stop while a reply is on its way. */
  readonly stop = output<void>();

  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>("textarea");
  private sizer: Autosize | null = null;

  protected readonly SEND = glyph("arrow-up");
  protected readonly STOP = glyph("stop");
  protected readonly hostClass = promptInputStyles();
  protected readonly busy = computed(() => isPromptBusy(this.status()));
  /**
   * Nothing to send: the button looks disabled, but with `aria-disabled`
   * rather than `disabled`, so a reader on Stop keeps their focus when the
   * reply ends and it turns back into an empty Send. `submit` ignores the press.
   */
  protected readonly empty = computed(
    () => !this.isDisabled() && !this.busy() && !canSubmitPrompt(this.value(), this.status()),
  );

  constructor() {
    // Text fields read pointer vs keyboard for a quiet focus state on click.
    afterNextRender(() => trackFocusModality());
    afterNextRender(() => {
      this.sizer = autosize(this.textarea().nativeElement);
    });
    // A value set from code (cleared after sending, or bound) fires no `input`
    // event: measure it once it's in the DOM.
    afterRenderEffect(() => {
      this.value();
      this.maxRows();
      this.sizer?.update();
    });
    inject(DestroyRef).onDestroy(() => {
      this.sizer?.destroy();
      this.sizer = null;
    });
  }

  protected setValue(next: string): void {
    this.value.set(next);
    this.onChange(next);
  }

  private submit(): void {
    const value = this.value();
    if (!canSubmitPrompt(value, this.status(), this.isDisabled())) return;
    this.submitted.emit(value);
    this.setValue("");
  }

  protected keydown(event: KeyboardEvent): void {
    if (!isPromptSubmitKey(event)) return;
    // Enter never adds a line here, even when there's nothing it can send.
    event.preventDefault();
    this.submit();
  }

  protected formSubmit(event: Event): void {
    event.preventDefault();
    this.submit();
  }

  protected mousedown(event: MouseEvent): void {
    if (event.defaultPrevented || this.isDisabled() || !pressFocusesPrompt(event.target)) return;
    event.preventDefault();
    this.textarea().nativeElement.focus();
  }

  protected buttonClick(): void {
    if (this.busy()) this.stop.emit();
  }

  // ── Forms ─────────────────────────────────────────────────────────────────

  protected onTouched: () => void = () => {};
  private onChange: (value: string) => void = () => {};

  /** The text; `null` (a form's `reset()`) empties it. */
  writeValue(value: string | null): void {
    this.value.set(value ?? "");
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = numberAttribute(value as string | number);
  return Number.isNaN(parsed) ? undefined : parsed;
}
