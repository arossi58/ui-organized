import {
  Component,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  viewChild,
  type Signal,
} from "@angular/core";
import {
  UioFieldError,
  UioInput,
  UioPasswordInput,
  UioPinInput,
  UioSelect,
  UioTextArea,
} from "@ui-organized/angular";
import {
  authCodeLength,
  mergeContactErrors,
  type BlockAuthFieldData,
  type BlockContactFieldData,
} from "@ui-organized/blocks-core";

/** PinInput's own placeholder, a ring in each empty box, for a code field that sets none. */
const PIN_PLACEHOLDER = "○";

/**
 * One field of a form built from data, as the library's own control: a Select,
 * a TextArea, a PasswordInput, a PinInput, or an Input of the field's type.
 * Contact, Checkout and AuthForm share it, so a field is drawn the same way in
 * all three. Internal: not exported.
 *
 * It goes on the cell the form draws around the control, which keeps the
 * form's own class and attributes. Whatever the form writes inside the cell
 * follows the control, as AuthForm's link and strength meter do:
 *
 * ```html
 * <div uioBlockField class="block-contact__field" [field]="field" [value]="…"></div>
 * ```
 */
@Component({
  selector: "div[uioBlockField]",
  standalone: true,
  imports: [UioFieldError, UioInput, UioPasswordInput, UioPinInput, UioSelect, UioTextArea],
  template: `
    @switch (field().type) {
      @case ("select") {
        <div
          uioSelect
          [label]="field().label"
          [helperText]="field().description"
          [error]="error()"
          [required]="field().required ?? false"
          [name]="field().name"
          [placeholder]="field().placeholder"
          [disabled]="disabled()"
          [options]="options()"
          [value]="value()"
          (valueChange)="$event !== undefined && valueChange.emit($event)"
        ></div>
      }
      @case ("textarea") {
        <!-- TextArea takes its value as a form control does: see the constructor. -->
        <div
          uioTextArea
          [label]="field().label"
          [helperText]="field().description"
          [error]="error()"
          [required]="field().required ?? false"
          [name]="field().name"
          [placeholder]="field().placeholder"
          [disabled]="disabled()"
          [resize]="'vertical'"
        ></div>
      }
      @case ("password") {
        <!-- PasswordInput takes its value as a form control does, as TextArea does. -->
        <div
          uioPasswordInput
          [label]="field().label"
          [helperText]="field().description"
          [error]="error()"
          [required]="field().required ?? false"
          [name]="field().name"
          [placeholder]="field().placeholder"
          [disabled]="disabled()"
          [autocomplete]="field().autoComplete"
        ></div>
      }
      @case ("code") {
        <!--
          The boxes take digits, and are marked as a one-time code for autofill
          when the field's token says so: PinInput has no autocomplete of its
          own. Nor does it tie its error to its boxes, so the field draws the
          message itself, as an alert: it is said when it arrives, which is when
          focus lands on the first box.
        -->
        <div
          uioPinInput
          [label]="field().label"
          [helperText]="field().description"
          [error]="!!error()"
          [required]="field().required ?? false"
          [name]="field().name"
          [placeholder]="field().placeholder ?? pinPlaceholder"
          [disabled]="disabled()"
          [length]="codeLength()"
          [otp]="field().autoComplete === 'one-time-code'"
          [value]="value()"
          (valueChange)="valueChange.emit($event)"
          (valueComplete)="valueComplete.emit($event)"
        ></div>
        <span uioFieldError role="alert" [message]="error()"></span>
      }
      @default {
        <div
          uioInput
          [label]="field().label"
          [helperText]="field().description"
          [error]="error()"
          [required]="field().required ?? false"
          [name]="field().name"
          [placeholder]="field().placeholder"
          [disabled]="disabled()"
          [type]="field().type ?? 'text'"
          [autocomplete]="field().autoComplete"
          [value]="value()"
          (valueChange)="valueChange.emit($event)"
        ></div>
      }
    }
    <ng-content />
  `,
})
export class BlockField {
  readonly field = input.required<BlockContactFieldData | BlockAuthFieldData>();
  /** The field's value now. */
  readonly value = input<string>("");
  /** What is wrong with it, shown under the control. */
  readonly error = input<string | undefined>(undefined);
  /** Whether the control takes no input, as while a form is sending. */
  readonly disabled = input(false);
  /** The new value, whenever the reader changes it. */
  readonly valueChange = output<string>();
  /** A `code` field only: the value, once every box is filled. */
  readonly valueComplete = output<string>();

  private readonly textArea = viewChild(UioTextArea);
  private readonly passwordControl = viewChild(UioPasswordInput);
  private readonly inputControl = viewChild(UioInput);
  private readonly selectControl = viewChild(UioSelect);
  private readonly pinControl = viewChild(UioPinInput);
  private heard: UioTextArea | UioPasswordInput | undefined;

  protected readonly pinPlaceholder = PIN_PLACEHOLDER;
  protected readonly options = computed(() => {
    const field = this.field();
    return "options" in field ? (field.options ?? []) : [];
  });
  protected readonly codeLength = computed(() => {
    const field = this.field();
    return authCodeLength("length" in field ? field : {});
  });

  constructor() {
    // The library's TextArea and PasswordInput have no `value` to bind, only
    // the form-control interface (`writeValue`, `registerOnChange`), so the
    // field plays the forms directive: it writes the value and hears its
    // changes.
    effect(() => {
      const value = this.value();
      const control = this.textArea() ?? this.passwordControl();
      if (control === undefined) return;
      if (this.heard !== control) {
        this.heard = control;
        control.registerOnChange((next) => this.valueChange.emit(next));
      }
      untracked(() => control.writeValue(value));
    });
  }

  /**
   * Put the control back on `value`. The library's controls keep what was
   * typed or picked, so a form whose values are its caller's calls this after
   * a change the caller may not have followed.
   */
  hold(): void {
    const value = this.value();
    const control = this.inputControl() ?? this.selectControl() ?? this.pinControl();
    if (control && (control.value() ?? "") !== value) control.value.set(value);
    (this.textArea() ?? this.passwordControl())?.writeValue(value);
  }
}

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The errors a form built from data shows, and the two ways they change. */
export interface FieldErrors {
  /** Every error to show, by field name: the form's own, with the caller's over them. */
  shown: Signal<Record<string, string>>;
  /** Replace the form's own errors, as a submit does with what it found. */
  setOwn: (errors: Record<string, string>) => void;
  /** The reader changed `name`: its own error goes, and the caller's is answered. */
  answer: (name: string) => void;
}

/**
 * The errors Contact and Checkout show under their fields: the block's own,
 * from its last submit, with the caller's (a server's, say) over them. Either
 * leaves its field when the field changes, and the caller's come back only
 * when the caller sends different ones.
 */
export function fieldErrors(errors: Signal<Record<string, string> | undefined>): FieldErrors {
  const ownErrors = signal<Record<string, string>>({});
  const callerKey = computed(() => errorsKey(errors()));
  const dismissed = signal<{ key: string; names: string[] }>({ key: "", names: [] });
  const shown = computed(() => {
    const answered = dismissed();
    return mergeContactErrors(
      ownErrors(),
      errors(),
      answered.key === callerKey() ? answered.names : [],
    );
  });

  const answer = (name: string) => {
    ownErrors.update((current) => {
      if (!(name in current)) return current;
      const { [name]: _cleared, ...rest } = current;
      return rest;
    });
    const key = callerKey();
    dismissed.update((current) => {
      const names = current.key === key ? current.names : [];
      return names.includes(name) && current.key === key
        ? current
        : { key, names: [...names, name] };
    });
  };

  return { shown, setOwn: (found) => ownErrors.set(found), answer };
}
