import {
  Component,
  DOCUMENT,
  OnDestroy,
  computed,
  inject,
  input,
  output,
  signal,
  type Signal,
} from "@angular/core";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  clipboardStyles,
  clipboardTriggerLabel,
  type ClipboardVariants,
  type ControlSize,
} from "@ui-organized/core";
import { createCopyStatus, type CopyCallbacks } from "@ui-organized/core/clipboard";
import { UioPart, stateFlag } from "../part.js";
import { nextMachineId } from "../part-ids.js";
import { UioButton } from "../button/button.js";
import { UioIcon } from "../icons/icon.js";
import { glyph } from "../icons/glyph.js";

export type ClipboardSize = NonNullable<ClipboardVariants["size"]>;
export type ClipboardVariant = NonNullable<ClipboardVariants["variant"]>;

/**
 * A value with a copy button attached.
 *
 * ```html
 * <div uioClipboard value="https://ui-organized.dev" label="Share link"></div>
 * ```
 *
 * ── `data-copied`, on four elements at once ─────────────────────────────────
 *
 * The state is one boolean and Ark writes it onto the root, the label, the
 * control, the input **and** the trigger, so a stylesheet can react at whichever
 * level it needs to. None of those is `UioPart` vocabulary — `data-copied` is
 * this machine's own word — so each one is written here, where they are visible
 * together.
 *
 * ── Two things Ark spells oddly, and both are reproduced ────────────────────
 *
 * The input reports `data-readonly="true"`, not the presence-only `""` that
 * every other boolean state attribute in this system uses. That is zag's own
 * inconsistency rather than a decision, and it is not this port's to correct:
 * the gate compares attribute *values*, so `stateFlag` here would be a
 * difference invented by Angular. It is safe because no stylesheet selects on
 * it — see `state-contract.json`, where Clipboard reads no attributes at all.
 *
 * The trigger's accessible name is its visible label, and changes with it on
 * copy ("Copy" → "Copied"), which is what makes the swap announced rather than
 * merely seen. Ark's own name is a fixed "Copy to clipboard", and every port
 * replaces it, because a name that does not contain the visible text fails
 * WCAG 2.5.3 the moment `copyLabel` changes. See `clipboardTriggerLabel`.
 *
 * ── The copy itself ─────────────────────────────────────────────────────────
 *
 * The copied state is entered only once the write succeeds. A refused write (a
 * page without clipboard permission, an iframe without `clipboard-write`) keeps
 * the trigger on `copyLabel` and goes to `copyError`, never to an unhandled
 * rejection. The write and the state are `@ui-organized/core/clipboard`'s,
 * shared with the other three libraries, which used to take zag's machine and
 * say "Copied" whatever happened.
 */
@Component({
  selector: "div[uioClipboard]",
  standalone: true,
  imports: [UioButton, UioIcon],
  template: `
    @if (label(); as text) {
      <label
        class="field__label"
        data-scope="clipboard"
        data-part="label"
        [id]="partId('label')"
        [attr.for]="partId('input')"
        [attr.data-copied]="flag(copied())"
        >{{ text }}</label
      >
    }
    <div
      class="clipboard__control"
      data-scope="clipboard"
      data-part="control"
      [attr.data-copied]="flag(copied())"
    >
      @if (variant() === "input") {
        <!--
          Read-only rather than disabled: the value still has to be selectable
          with a pointer, and a disabled input is not.
        -->
        <input
          class="clipboard__input"
          data-scope="clipboard"
          data-part="input"
          readonly
          data-readonly="true"
          [id]="partId('input')"
          [attr.value]="value()"
          [attr.data-copied]="flag(copied())"
          (focus)="selectAll($event)"
          (copy)="status.copied(callbacks())"
        />
      }
      <!--
        The trigger *is* the library button, so the copy control inherits every
        interactive token instead of restating them. React reaches the same place
        through Ark's asChild; Angular just puts both on one element.
      -->
      <button
        uioButton
        intent="secondary"
        type="button"
        data-scope="clipboard"
        data-part="trigger"
        [size]="size()"
        [attr.aria-label]="triggerLabel()"
        [attr.data-copied]="flag(copied())"
        (click)="copy()"
      >
        <!--
          Both the glyph and the word swap, and each sits in its own Indicator —
          the same two elements Ark renders, so the shared stylesheet's
          .clipboard__indicator still selects the icon alone.
        -->
        <div class="clipboard__indicator" data-scope="clipboard" data-part="indicator">
          <span uioIcon [name]="glyph(copied() ? 'check' : 'copy')" [size]="iconSize()"></span>
        </div>
        <div data-scope="clipboard" data-part="indicator">
          {{ copied() ? copiedLabel() : copyLabel() }}
        </div>
      </button>
    </div>
    @if (helperText(); as text) {
      <span class="field__description">{{ text }}</span>
    }
  `,
  host: {
    "[class]": "hostClass()",
    "[id]": "rootId",
    "[attr.data-copied]": "flag(copied())",
  },
})
export class UioClipboard extends UioPart implements OnDestroy {
  readonly scope = "clipboard";
  readonly part = "root";

  readonly value = input("");
  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  readonly variant = input<ClipboardVariant>("input");
  readonly size = input<ClipboardSize>("md");
  readonly copyLabel = input("Copy");
  readonly copiedLabel = input("Copied");
  /** Milliseconds the copied state stays visible. Ark's default is 3000. */
  readonly timeout = input(3000);
  /** `true` each time a copy succeeds. */
  readonly statusChange = output<boolean>();
  /** The reason a copy failed, such as a browser refusing clipboard access. */
  readonly copyError = output<unknown>();

  private readonly machine = nextMachineId();
  private readonly document = inject(DOCUMENT);

  protected readonly copied = signal(false);
  protected readonly status = createCopyStatus((copied) => this.copied.set(copied));
  protected readonly flag = stateFlag;
  protected readonly glyph = glyph;
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size() as ControlSize]);

  /**
   * Deliberately *not* `UioPart.readOnly`.
   *
   * The base writes a presence-only `data-readonly=""`, which is right for every
   * other control in this library and wrong here: zag's clipboard input carries
   * the literal `"true"`. The root, which is what this class is, reports no
   * read-only state at all — only the input does, and it does it in the
   * template.
   */
  override readonly readOnly: Signal<boolean> = signal(false);

  protected readonly triggerLabel = computed(() =>
    clipboardTriggerLabel(this.copied(), this.copyLabel(), this.copiedLabel()),
  );
  protected readonly hostClass = computed(() =>
    clsx(clipboardStyles({ size: this.size(), variant: this.variant() })),
  );

  get rootId(): string {
    return `clip:${this.machine}`;
  }
  protected partId(part: string): string {
    return `clip:${this.machine}:${part}`;
  }

  ngOnDestroy(): void {
    this.status.destroy();
  }

  /** Focusing the value box selects it, so a keyboard user can copy manually. */
  protected selectAll(event: Event): void {
    (event.target as HTMLInputElement | null)?.select();
  }

  copy(): void {
    void this.status.copy(this.value(), this.callbacks(), this.document);
  }

  protected callbacks(): CopyCallbacks {
    return {
      timeout: this.timeout(),
      onStatusChange: (copied) => this.statusChange.emit(copied),
      onCopyError: (error) => this.copyError.emit(error),
    };
  }
}
