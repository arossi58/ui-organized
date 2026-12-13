import {
  Component,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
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
  UioInput,
  UioSegmentedControl,
  UioSelect,
  UioTextArea,
  type SegmentedControlItem,
} from "@ui-organized/angular";
import {
  contactFields,
  contactFirstInvalid,
  contactInitialValues,
  contactSubmission,
  mergeContactErrors,
  resolveContactTopic,
  validateContact,
  type BlockContactMessagesData,
  type BlockContactStatus,
  type BlockContactSubmission,
} from "@ui-organized/blocks-core";
import type { ContactField, ContactTopics } from "./types";

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/**
 * The form `UioContact` and `UioContactDialog` share: it holds the values,
 * validates them on submit, shows what is wrong under each field, and hands
 * the caller a submission only when nothing is. Internal: not exported.
 *
 * Sending is the caller's, and `status` is how it says where that is. The
 * slots come in as templates, since each block projects them from its own
 * content.
 */
@Component({
  selector: "form[uioContactForm]",
  standalone: true,
  imports: [
    NgTemplateOutlet,
    UioAlert,
    UioButton,
    UioInput,
    UioSegmentedControl,
    UioSelect,
    UioTextArea,
  ],
  template: `
    @if (message(); as shownMessage) {
      <!--
        A success is news, said when there is a pause; the Alert inside an
        error says its own, at once.
      -->
      <div
        #alert
        class="block-contact__alert"
        [attr.role]="shownMessage.variant === 'success' ? 'status' : null"
        tabindex="-1"
      >
        <div uioAlert [variant]="shownMessage.variant" [title]="shownMessage.title">
          @if (shownMessage.body; as body) {
            <ng-container [ngTemplateOutlet]="body" />
          }
        </div>
      </div>
    }
    @if (topics(); as question) {
      @if (question.options.length > 0) {
        <div class="block-contact__topics">
          <div
            uioSegmentedControl
            [aria-label]="question.label"
            [disabled]="busy()"
            [items]="topicItems()"
            [value]="topicValue()"
            (valueChange)="onTopicValue($event)"
          ></div>
        </div>
      }
    }
    <div class="block-contact__fields">
      @for (field of shownFields(); track field.name) {
        <div
          [class]="
            field.width === 'half'
              ? 'block-contact__field block-contact__field--half'
              : 'block-contact__field block-contact__field--full'
          "
          [attr.data-contact-field]="field.name"
        >
          @switch (field.type) {
            @case ("select") {
              <div
                uioSelect
                [label]="field.label"
                [helperText]="field.description"
                [error]="shown()[field.name]"
                [required]="field.required ?? false"
                [name]="field.name"
                [placeholder]="field.placeholder"
                [disabled]="busy()"
                [options]="field.options ?? []"
                [value]="values()[field.name] ?? ''"
                (valueChange)="change(field.name, $event)"
              ></div>
            }
            @case ("textarea") {
              <!-- TextArea takes its value as a form control does: see the constructor. -->
              <div
                uioTextArea
                [label]="field.label"
                [helperText]="field.description"
                [error]="shown()[field.name]"
                [required]="field.required ?? false"
                [name]="field.name"
                [placeholder]="field.placeholder"
                [disabled]="busy()"
                [resize]="'vertical'"
              ></div>
            }
            @default {
              <div
                uioInput
                [label]="field.label"
                [helperText]="field.description"
                [error]="shown()[field.name]"
                [required]="field.required ?? false"
                [name]="field.name"
                [placeholder]="field.placeholder"
                [disabled]="busy()"
                [type]="field.type ?? 'text'"
                [autocomplete]="field.autoComplete"
                [value]="values()[field.name] ?? ''"
                (valueChange)="change(field.name, $event)"
              ></div>
            }
          }
        </div>
      }
    </div>
    @if (honeypot() != null) {
      <div class="block-contact__trap" aria-hidden="true">
        <input
          #trap
          type="text"
          [attr.name]="honeypot()"
          tabindex="-1"
          autocomplete="off"
          value=""
        />
      </div>
    }
    @if (captcha(); as slot) {
      <div class="block-contact__captcha"><ng-container [ngTemplateOutlet]="slot" /></div>
    }
    <div class="block-contact__submit">
      <button uioButton [type]="'submit'" [loading]="busy()">{{ submitLabel() }}</button>
    </div>
    @if (note(); as slot) {
      <div class="block-contact__note text-default-body-small">
        <ng-container [ngTemplateOutlet]="slot" />
      </div>
    }
  `,
  host: {
    class: "block-contact__form",
    novalidate: "",
    "(submit)": "submit($event)",
  },
})
export class ContactForm {
  readonly fields = input<readonly ContactField[]>([]);
  readonly topics = input<ContactTopics | undefined>(undefined);
  /** The caller's topic: when set, choosing only emits `topicChange`. */
  readonly topic = input<string | undefined>(undefined);
  readonly defaultTopic = input<string | undefined>(undefined);
  readonly status = input<BlockContactStatus>("idle");
  readonly successTitle = input<string | undefined>(undefined);
  readonly errorTitle = input<string | undefined>(undefined);
  readonly errors = input<Record<string, string> | undefined>(undefined);
  readonly messages = input<BlockContactMessagesData | undefined>(undefined);
  readonly honeypot = input<string | undefined>(undefined);
  readonly submitLabel = input<string | undefined>(undefined);
  readonly successMessage = input<TemplateRef<unknown> | undefined>(undefined);
  readonly errorMessage = input<TemplateRef<unknown> | undefined>(undefined);
  readonly captcha = input<TemplateRef<unknown> | undefined>(undefined);
  readonly note = input<TemplateRef<unknown> | undefined>(undefined);

  readonly topicChange = output<string>();
  readonly contactSubmit = output<BlockContactSubmission>();

  private readonly formElement = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly alert = viewChild<unknown, ElementRef<HTMLElement>>("alert", {
    read: ElementRef,
  });
  private readonly trap = viewChild<unknown, ElementRef<HTMLInputElement>>("trap", {
    read: ElementRef,
  });
  private readonly segmented = viewChild(UioSegmentedControl);
  private readonly textAreas = viewChildren(UioTextArea);
  private readonly heard = new WeakSet<UioTextArea>();

  protected readonly shownFields = computed(() => contactFields(this.fields(), this.topics()));
  protected readonly busy = computed(() => this.status() === "submitting");

  /** What has been typed or chosen since the form began, or was last sent. */
  private readonly typed = signal<Record<string, string>>({});
  protected readonly values = computed<Record<string, string>>(() => ({
    ...contactInitialValues(this.shownFields(), this.topics()),
    ...this.typed(),
  }));

  /** The block's own topic, once one is chosen: until then, `defaultTopic`. */
  private readonly ownTopic = signal<string | undefined>(undefined);
  private readonly chosen = computed(() => {
    const topic = this.topic();
    return resolveContactTopic(
      this.topics(),
      topic !== undefined ? topic : (this.ownTopic() ?? this.defaultTopic()),
    );
  });
  private readonly options = computed(() => this.topics()?.options ?? []);
  protected readonly topicItems = computed<SegmentedControlItem[]>(() =>
    this.options().map((option, index) => ({ value: String(index), label: option.label })),
  );
  protected readonly topicValue = computed(() => {
    const chosen = this.chosen();
    return String(this.options().findIndex((option) => option.value === chosen));
  });

  /**
   * The block's own errors, from its last submit, and which of the caller's
   * the reader has since answered by changing the field.
   */
  private readonly ownErrors = signal<Record<string, string>>({});
  private readonly callerKey = computed(() => errorsKey(this.errors()));
  private readonly dismissed = signal<{ key: string; names: string[] }>({ key: "", names: [] });
  protected readonly shown = computed(() => {
    const dismissed = this.dismissed();
    return mergeContactErrors(
      this.ownErrors(),
      this.errors(),
      dismissed.key === this.callerKey() ? dismissed.names : [],
    );
  });

  protected readonly message = computed(() => {
    const status = this.status();
    const found =
      status === "success"
        ? { variant: "success" as const, title: this.successTitle(), body: this.successMessage() }
        : status === "error"
          ? { variant: "error" as const, title: this.errorTitle(), body: this.errorMessage() }
          : null;
    return found != null && (found.title != null || found.body != null) ? found : null;
  });

  /** Counted from mount, and only once mounted: a server render has no clock the browser would agree with. */
  private mountedAt: number | null = null;
  /** The status last rendered: `null` until the first render. */
  private lastStatus: BlockContactStatus | null = null;

  constructor() {
    afterNextRender(() => (this.mountedAt = Date.now()));

    // The library's TextArea has no `value` to bind, only the form-control
    // interface (`writeValue`, `registerOnChange`), so the form plays the
    // forms directive: it writes each one's value and hears its changes.
    effect(() => {
      const values = this.values();
      for (const area of this.textAreas()) {
        const name = area.name();
        if (name === undefined) continue;
        if (!this.heard.has(area)) {
          this.heard.add(area);
          area.registerOnChange((value) => {
            const now = area.name();
            if (now !== undefined) this.change(now, value);
          });
        }
        const value = values[name] ?? "";
        untracked(() => area.writeValue(value));
      }
    });

    // When the caller says it was sent: back to the values the form began
    // with, and focus on the message that says so. An error keeps what was
    // typed. A form that mounts already sent does neither.
    afterRenderEffect(() => {
      const status = this.status();
      const alert = this.alert()?.nativeElement;
      untracked(() => {
        const last = this.lastStatus;
        if (last === status) return;
        this.lastStatus = status;
        if (last === null || status !== "success") return;
        this.typed.set({});
        this.ownErrors.set({});
        this.ownTopic.set(undefined);
        const trap = this.trap()?.nativeElement;
        if (trap) trap.value = "";
        alert?.focus();
      });
    });
  }

  protected change(name: string, value: string): void {
    this.typed.update((current) => ({ ...current, [name]: value }));
    this.ownErrors.update((current) => {
      if (!(name in current)) return current;
      const { [name]: _cleared, ...rest } = current;
      return rest;
    });
    const key = this.callerKey();
    this.dismissed.update((current) => {
      const names = current.key === key ? current.names : [];
      return names.includes(name) && current.key === key
        ? current
        : { key, names: [...names, name] };
    });
  }

  protected onTopicValue(next: string): void {
    const option = this.options()[Number(next)];
    if (option && option.value !== this.chosen()) {
      if (this.topic() === undefined) this.ownTopic.set(option.value);
      this.topicChange.emit(option.value);
    }
    // The SegmentedControl has moved itself. Where the topic is the caller's
    // and didn't follow, put it back on the chosen one: after it has drawn the
    // press, or its radio, which the browser checked, would never be told to
    // uncheck.
    if (this.segmented()?.value() !== this.topicValue()) {
      afterNextRender(() => this.segmented()?.value.set(this.topicValue()), {
        injector: this.injector,
      });
    }
  }

  private focusField(name: string): void {
    const cell = [...this.formElement.querySelectorAll<HTMLElement>("[data-contact-field]")].find(
      (element) => element.dataset["contactField"] === name,
    );
    cell?.querySelector<HTMLElement>(".field__control, .select-field__trigger")?.focus();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const fields = this.shownFields();
    const values = this.values();
    const current = Object.fromEntries(
      fields.map((field) => [field.name, values[field.name] ?? ""]),
    );
    const found = validateContact(fields, current, this.messages());
    this.ownErrors.set(found);
    const first = contactFirstInvalid(fields, found);
    if (first != null) {
      this.focusField(first);
      return;
    }
    this.contactSubmit.emit(
      contactSubmission(fields, this.topics(), current, this.chosen(), {
        trapped: this.honeypot() != null && (this.trap()?.nativeElement.value ?? "") !== "",
        elapsedMs: this.mountedAt == null ? 0 : Date.now() - this.mountedAt,
      }),
    );
  }
}
