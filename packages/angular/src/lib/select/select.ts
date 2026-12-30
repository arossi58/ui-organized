import { Overlay } from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import {
  AfterViewInit,
  ApplicationRef,
  Component,
  DOCUMENT,
  ElementRef,
  EmbeddedViewRef,
  OnDestroy,
  OnInit,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  type Signal,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { clsx } from "clsx";
import { NgTemplateOutlet } from "@angular/common";
import {
  CONTROL_ICON_SIZE,
  createTypeaheadState,
  isTypeaheadKey,
  isTypingAhead,
  measureTagRow,
  selectFieldStyles,
  tagStyles,
  typeahead,
  type ControlSize,
  type SelectVariants,
} from "@ui-organized/core";
import { UioPart, stateFlag } from "../part.js";
import { VISUALLY_HIDDEN_INPUT, nextMachineId } from "../part-ids.js";
import { UioFieldContext } from "../field/field-context.js";
import { UioFieldError } from "../field-error/field-error.js";
import { UioIcon } from "../icons/icon.js";
import { AnchoredSurface } from "../overlay/anchored.js";
import { anchoredPositions } from "../overlay/anchor.js";
import { pushLayer, removeLayer, type DismissibleLayer } from "../overlay/dismiss.js";
import { flushNow } from "../overlay/flush.js";
import { restoreFocus } from "../overlay/focus.js";
import { moveHighlight } from "../overlay/roving.js";
import { applySurfaceStacking, raiseSurface, setSurfaceInteractive } from "../overlay/surface.js";
import { glyph } from "../icons/glyph.js";
import { formReset, sameValue } from "../form-reset.js";

export type SelectSize = NonNullable<SelectVariants["size"]>;
export type SelectVariant = NonNullable<SelectVariants["variant"]>;

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * A single-choice dropdown, with its label, helper text and error already wired
 * to it.
 *
 * ```html
 * <div uioSelect label="Fruit" [options]="fruit" formControlName="fruit"></div>
 * ```
 *
 * ── Three things that look like details and are not ─────────────────────────
 *
 * **The label is a Select part, not a Field part.** Ark's Select renders its own
 * Label — `data-scope="select"` — but gives it the *field's* id, because three
 * separate references point at it: the trigger's `aria-labelledby`, the
 * listbox's, and the hidden native select's. That is also why the ghost variant
 * hides the label instead of dropping it: with no Label element all three
 * references dangle, and a dangling IDREF outranks any `aria-label` beside it,
 * so the field ends up with no accessible name at all.
 *
 * **The hidden `<select>` is the form control.** It is what carries `name`,
 * `required` and `disabled`, and what a plain HTML form submits. The visible
 * trigger is a `role="combobox"` button; both carry `aria-describedby`.
 *
 * **The listbox keeps focus; the option is only named.** Ark drives the popup
 * with `aria-activedescendant`, so `[data-highlighted]` — which is the whole
 * hover treatment in the shared stylesheet — sits on an option that does not
 * have DOM focus. See `overlay/roving.ts` for why the CDK's
 * `ActiveDescendantKeyManager` could not supply it.
 *
 * ── The Angular-specific win ────────────────────────────────────────────────
 *
 * `ControlValueAccessor`, so `[(ngModel)]` and Reactive Forms both drive it,
 * including `control.disable()` reaching every part's `data-disabled`. React has
 * no equivalent; this is capability rather than parity debt.
 */
@Component({
  selector: "div[uioSelect]",
  standalone: true,
  exportAs: "uioSelect",
  imports: [UioIcon, UioFieldError, NgTemplateOutlet],
  providers: [
    UioFieldContext,
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioSelect), multi: true },
  ],
  template: `
    <div
      class="select-field__control"
      data-scope="select"
      data-part="root"
      [id]="selectId"
      [attr.data-invalid]="flag(invalid())"
    >
      @if (label(); as text) {
        <label
          [class]="labelClass()"
          data-scope="select"
          data-part="label"
          [id]="field.partId('label')"
          [attr.for]="field.controlId"
          [attr.data-invalid]="flag(invalid())"
          [attr.data-disabled]="flag(isDisabled())"
          [attr.data-required]="flag(required())"
          >{{ text }}
          @if (required() && !isGhost()) {
            <span class="field__required" aria-hidden="true"></span>
          }
        </label>
      }
      <!--
        With multiple, the chosen values are tags, which hold buttons and so cannot
        sit inside the trigger <button>. Ark's Control part becomes the box: the
        trigger still draws the border and every state, stretched under the tags,
        the clear button and the chevron. See Select.css.
      -->
      @if (multiple()) {
        <div
          class="select-field__box"
          data-scope="select"
          data-part="control"
          [id]="partId('control')"
          [attr.data-state]="openState()"
          [attr.data-focus]="flag(focused())"
          [attr.data-disabled]="flag(isDisabled())"
          [attr.data-invalid]="flag(invalid())"
        >
          <ng-container [ngTemplateOutlet]="trigger" />
          <div #tagRow class="select-field__tags" aria-hidden="true">
            @for (option of chosenOptions(); track option.value; let i = $index) {
              <span [class]="TAG" data-tag="" [attr.data-overflowed]="i >= shown() ? '' : null"
                ><span class="tag__label">{{ option.label }}</span
                ><button
                  type="button"
                  class="tag__remove"
                  tabindex="-1"
                  [attr.aria-label]="'Remove ' + option.label"
                  (pointerdown)="$event.preventDefault()"
                  (click)="removeValue(option.value)"
                >
                  <span uioIcon [name]="glyph('close')" [size]="12"></span></button
              ></span>
            }
            @if (more() > 0) {
              <span [class]="TAG_MORE"
                ><span class="tag__label">+{{ more() }}</span></span
              >
            }
          </div>
          <button
            class="select-field__clear"
            data-scope="select"
            data-part="clear-trigger"
            type="button"
            [id]="partId('clear-trigger')"
            [attr.aria-label]="clearLabel()"
            [attr.hidden]="values().length ? null : ''"
            [attr.data-invalid]="flag(invalid())"
            [attr.data-disabled]="flag(isDisabled())"
            [disabled]="isDisabled()"
            (click)="clearAll()"
          >
            <span uioIcon [name]="glyph('close')" [size]="16"></span>
          </button>
          <ng-container [ngTemplateOutlet]="indicator" />
        </div>
      } @else {
        <ng-container [ngTemplateOutlet]="trigger" />
      }
      <ng-template #trigger>
        <button
          class="select-field__trigger text-default-body-large"
          data-scope="select"
          data-part="trigger"
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          [id]="partId('trigger')"
          [attr.data-state]="openState()"
          [attr.aria-expanded]="open() ? 'true' : 'false'"
          [attr.aria-invalid]="invalid() ? 'true' : 'false'"
          [attr.aria-required]="required() ? 'true' : 'false'"
          [attr.aria-labelledby]="label() ? field.partId('label') : null"
          [attr.aria-describedby]="field.describedBy()"
          [attr.aria-controls]="open() ? partId('content') : null"
          [attr.data-placement]="anchored.placement()"
          [attr.data-side]="anchored.side()"
          [attr.data-placeholder-shown]="flag(!hasValue())"
          [attr.data-invalid]="flag(invalid())"
          [attr.data-disabled]="flag(isDisabled())"
          [disabled]="isDisabled()"
          (click)="toggle()"
          (keydown)="onTriggerKeydown($event)"
          (focus)="focused.set(true)"
          (blur)="focused.set(false); onTouched()"
        >
          <span
            [class]="valueClass()"
            data-scope="select"
            data-part="value-text"
            [attr.data-focus]="flag(focused())"
            [attr.data-invalid]="flag(invalid())"
            [attr.data-disabled]="flag(isDisabled())"
            >{{ valueText() }}</span
          >
          @if (!multiple()) {
            <ng-container [ngTemplateOutlet]="indicator" />
          }
        </button>
      </ng-template>
      <ng-template #indicator>
        <div
          class="select-field__icon"
          data-scope="select"
          data-part="indicator"
          aria-hidden="true"
          [attr.data-state]="openState()"
          [attr.data-invalid]="flag(invalid())"
          [attr.data-disabled]="flag(isDisabled())"
        >
          <span uioIcon [name]="glyph('chevron-down')" [size]="iconSize()"></span>
        </div>
      </ng-template>
      <!--
        The control a form actually submits. Ark calls it HiddenSelect; it takes
        the name and the validation attributes, which the visible trigger does
        not. Both take the field's description: Ark 5.40 gave the trigger one
        too, so the error or helper text is read where focus actually lands.
      -->
      <select
        aria-hidden="true"
        tabindex="-1"
        [id]="field.controlId"
        [attr.style]="HIDDEN"
        [attr.name]="name()"
        [attr.required]="required() ? '' : null"
        [disabled]="isDisabled()"
        [attr.aria-labelledby]="label() ? field.partId('label') : null"
        [attr.aria-describedby]="field.describedBy()"
        [attr.multiple]="multiple() ? '' : null"
        [value]="multiple() ? '' : (value() ?? '')"
      >
        <!--
          The placeholder option, and only while nothing is chosen. Ark drops it
          the moment there is a value — leaving it would offer "no answer" as a
          choice in a native form long after one had been made.
        -->
        @if (!hasValue()) {
          <option value=""></option>
        }
        <!--
          Each option says whether it is chosen, in single mode too. The
          select's own [value] is set before the @for below has created any
          options, so on its own it selects nothing, and the browser falls back
          to the first option: a Select that starts on its second option sent
          its first one (#317).
        -->
        @for (option of options(); track option.value) {
          <option
            [value]="option.value"
            [disabled]="!!option.disabled"
            [selected]="isChosen(option.value)"
          >
            {{ option.label }}
          </option>
        }
      </select>
    </div>
    @if (helperVisible()) {
      <span
        class="field__description"
        data-scope="field"
        data-part="helper-text"
        [id]="field.partId('helper-text')"
        >{{ helperText() }}</span
      >
    }
    <span uioFieldError [message]="errorMessage()"></span>

    <!-- See UioPopover: a container anchored on the host is re-homed by projection. -->
    <ng-container #anchor />
    <ng-template #surface>
      <div
        class="select-positioner"
        data-scope="select"
        data-part="positioner"
        [id]="partId('positioner')"
      >
        <div
          [class]="popupClass()"
          data-scope="select"
          data-part="content"
          role="listbox"
          tabindex="0"
          [id]="partId('content')"
          [attr.data-state]="openState()"
          [attr.hidden]="open() ? null : ''"
          [attr.data-placement]="anchored.placement()"
          [attr.data-side]="anchored.side()"
          [attr.aria-labelledby]="label() ? field.partId('label') : null"
          [attr.aria-multiselectable]="multiple() ? 'true' : null"
          [attr.aria-activedescendant]="activeDescendant()"
          [attr.data-activedescendant]="activeDescendant()"
          (keydown)="onListKeydown($event)"
        >
          @for (option of options(); track option.value) {
            <div
              class="select-popup__item text-default-body-large"
              data-scope="select"
              data-part="item"
              role="option"
              [id]="optionId(option.value)"
              [attr.data-value]="option.value"
              [attr.aria-selected]="isChosen(option.value) ? 'true' : 'false'"
              [attr.data-state]="isChosen(option.value) ? 'checked' : 'unchecked'"
              [attr.data-disabled]="flag(!!option.disabled)"
              [attr.aria-disabled]="option.disabled ? 'true' : null"
              [attr.data-highlighted]="flag(highlightedValue() === option.value)"
              (click)="choose(option)"
              (pointermove)="highlight(option)"
            >
              <span
                data-scope="select"
                data-part="item-text"
                [attr.data-state]="isChosen(option.value) ? 'checked' : 'unchecked'"
                [attr.data-disabled]="flag(!!option.disabled)"
                [attr.data-highlighted]="flag(highlightedValue() === option.value)"
                >{{ option.label }}</span
              >
              <div
                class="select-popup__item-indicator"
                aria-hidden="true"
                data-scope="select"
                data-part="item-indicator"
                [attr.data-state]="isChosen(option.value) ? 'checked' : 'unchecked'"
                [attr.hidden]="isChosen(option.value) ? null : ''"
              >
                <span uioIcon [name]="glyph('check')" [size]="iconSize()"></span>
              </div>
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
  host: {
    // Rendered in the browser, not hydrated: see "Server rendering" in overlay/surface.ts.
    ngSkipHydration: "true",
    role: "group",
    "[class]": "hostClass()",
    "[id]": "field.rootId",
  },
})
export class UioSelect
  extends UioPart
  implements OnInit, AfterViewInit, OnDestroy, ControlValueAccessor
{
  protected readonly glyph = glyph;
  readonly scope = "field";
  readonly part = "root";

  readonly options = input<readonly SelectOption[]>([]);
  readonly value = model<string | undefined>(undefined);
  readonly open = model(false);
  readonly label = input<string | undefined>(undefined);
  readonly placeholder = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows a message; `true` marks the field invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  readonly size = input<SelectSize>("md");
  readonly variant = input<SelectVariant>("default");
  readonly name = input<string | undefined>(undefined);
  readonly required = input(false, { transform: booleanAttribute });
  readonly valueChange = output<string>();
  /**
   * Any number of choices: tags on one line with a "+N" for those that do not
   * fit, and a button that clears them all. The list stays open while choosing.
   * The chosen values are `values`, a model of their own: widening `value` to a
   * union would break `[(value)]="sig"` under strict templates.
   */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** With `multiple`: the chosen values. */
  readonly values = model<string[]>([]);
  /** With `multiple`: the clear-all button's accessible name. */
  readonly clearLabel = input("Clear all");

  /** `disabled` comes from the caller *or* from a reactive form's disabled state. */
  readonly disabledInput = input(false, {
    alias: "disabled",
    transform: booleanAttribute,
  });
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabledInput() || this.formDisabled());
  override readonly disabled: Signal<boolean> = this.isDisabled;
  override readonly invalid: Signal<boolean> = computed(() => !!this.error());
  /**
   * Deliberately *not* `UioPart.state`.
   *
   * This component's host is the field root, and Ark puts no `data-state` on it
   * — the open/closed state belongs to the trigger, the indicator and the
   * listbox, which are three elements further in. Overriding the base's `state`
   * would stamp `data-state="open"` on a `role="group"` that has no such state.
   */
  protected readonly openState = computed(() => (this.open() ? "open" : "closed"));

  readonly machine = nextMachineId();
  readonly anchored = new AnchoredSurface(inject(Overlay));
  protected readonly field = inject(UioFieldContext);
  /** Named `highlightedValue` because `UioPart.highlighted` is this element's own state. */
  protected readonly highlightedValue = signal<string | null>(null);
  /**
   * The type-ahead search, shared by the closed trigger and the open list as
   * zag shares one: a letter typed on the trigger and the next typed in the
   * list within the pause are one search.
   */
  private readonly search = createTypeaheadState();
  /**
   * Whether the *trigger* has DOM focus.
   *
   * Ark marks it on the value-text part alone — not on the trigger, and not
   * while the popup is open, when focus has moved to the listbox. It is the
   * state a user is left in after choosing an option, so it shows up the moment
   * anything drives this control by keyboard.
   */
  protected readonly focused = signal(false);

  protected readonly isGhost = computed(() => this.variant() === "ghost");
  protected readonly hostClass = computed(() =>
    selectFieldStyles({ size: this.size(), variant: this.variant() }),
  );
  protected readonly labelClass = computed(() =>
    this.isGhost() ? "select-field__label--hidden" : "field__label",
  );
  protected readonly popupClass = computed(() =>
    clsx("select-popup", this.isGhost() && "select-popup--ghost"),
  );
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size() as ControlSize]);
  /** Named `chosen` because `UioPart.selected` is this element's own state. */
  protected readonly chosen = computed(() =>
    this.options().find((option) => option.value === this.value()),
  );
  protected readonly chosenOptions = computed(() => {
    const values = this.values();
    return values
      .map((v) => this.options().find((option) => option.value === v))
      .filter((option): option is SelectOption => option != null);
  });
  protected readonly hasValue = computed(() =>
    this.multiple() ? this.values().length > 0 : !!this.chosen(),
  );
  protected readonly valueText = computed(() =>
    this.multiple()
      ? this.chosenOptions()
          .map((option) => option.label)
          .join(", ") ||
        this.placeholder() ||
        ""
      : (this.chosen()?.label ?? this.placeholder() ?? ""),
  );
  protected readonly valueClass = computed(() =>
    clsx(
      "select-field__value",
      this.multiple() && this.hasValue() && "select-field__value--hidden",
    ),
  );
  protected isChosen(value: string): boolean {
    return this.multiple() ? this.values().includes(value) : this.value() === value;
  }

  /** How many tags fit on the line; null until there is layout to measure. */
  private readonly fits = signal<number | null>(null);
  protected readonly shown = computed(() => this.fits() ?? this.chosenOptions().length);
  protected readonly more = computed(() => this.chosenOptions().length - this.shown());
  protected readonly TAG = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });
  protected readonly TAG_MORE = clsx(this.TAG, "select-field__tag-more");
  @ViewChild("tagRow") private tagRow?: ElementRef<HTMLElement>;
  private tagObserver?: ResizeObserver;
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  /** An error replaces the helper text rather than stacking under it. */
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.invalid());
  protected readonly activeDescendant = computed(() => {
    const value = this.highlightedValue();
    return value === null ? null : this.optionId(value);
  });

  protected readonly HIDDEN = VISUALLY_HIDDEN_INPUT;
  protected readonly flag = stateFlag;

  @ViewChild("surface", { static: true }) private surface!: TemplateRef<unknown>;
  @ViewChild("anchor", { read: ViewContainerRef, static: true }) private anchor!: ViewContainerRef;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);

  private surfaceView?: EmbeddedViewRef<unknown>;
  private applied = false;

  private readonly layer: DismissibleLayer = {
    surface: () => this.contentElement(),
    // With multiple, the whole box: a click on a tag's remove button is inside
    // the field, not outside the list.
    trigger: () =>
      this.multiple()
        ? this.host.nativeElement.querySelector<HTMLElement>('[data-part="control"]')
        : this.triggerElement(),
    dismiss: () => this.close(),
  };

  constructor() {
    super();
    this.field.bind({
      invalid: this.invalid,
      disabled: this.isDisabled,
      required: this.required,
      readOnly: signal(false),
    });
    this.field.describe("helper-text", this.helperVisible);
    effect(() => {
      this.open();
      untracked(() => this.sync());
    });
    // Re-measure the tag row after the selection changes and whenever it resizes.
    afterRenderEffect(() => {
      this.chosenOptions();
      const row = this.tagRow?.nativeElement;
      this.tagObserver?.disconnect();
      if (!row) return;
      const measure = () =>
        this.fits.set(measureTagRow(row, Number.parseFloat(getComputedStyle(row).columnGap) || 0));
      measure();
      if (typeof ResizeObserver === "undefined") return;
      this.tagObserver = new ResizeObserver(measure);
      this.tagObserver.observe(row);
      for (const tag of row.querySelectorAll(":scope > [data-tag]")) this.tagObserver.observe(tag);
    });
  }

  get selectId(): string {
    return `select:${this.machine}`;
  }
  partId(part: string): string {
    return `select:${this.machine}:${part}`;
  }
  /** Ark's option ids carry the value, so two selects on a page cannot collide. */
  optionId(value: string): string {
    return this.partId(`option:${value}`);
  }

  /**
   * `ngOnInit`, not `ngAfterViewInit`, and the queries are static because of it.
   *
   * `ngAfterViewInit` runs bottom-up: a select declared inside a dialog attaches
   * its overlay *before* the dialog attaches its own, so the CDK's single
   * container ends up holding the inner surface first. The other three libraries
   * portal each surface straight into `document.body`, where a dialog's backdrop
   * and popup land before anything declared inside them — and anything reading
   * the document in order sees a different tree for the same page.
   *
   * It is also the right order on its own terms: an inner surface should not
   * exist before the surface that contains it, because `hideOthersFrom` and the
   * browser's top layer both work from what is already there.
   */
  ngOnInit(): void {
    const trigger = this.triggerElement();
    const ref = this.anchored.create(
      trigger ?? this.host.nativeElement,
      // Ark's Select positions itself bottom-start with a 4px gutter; the popup
      // is as wide as the trigger, so there is no centring to do.
      anchoredPositions("bottom", "start", 4, 0, { flipAlignment: true }),
    );
    this.surfaceView = ref.attach(
      new TemplatePortal(this.surface, this.anchor),
    ) as EmbeddedViewRef<unknown>;
    applySurfaceStacking(ref);
    setSurfaceInteractive(ref, false);
  }

  /**
   * The trigger exists by now for certain, where `ngOnInit` only creates the
   * overlay early enough to keep the container in document order.
   */
  ngAfterViewInit(): void {
    const trigger = this.triggerElement();
    if (trigger) this.anchored.setAnchor(trigger);
  }

  ngOnDestroy(): void {
    this.tagObserver?.disconnect();
    removeLayer(this.layer);
    this.anchored.dispose();
  }

  toggle(): void {
    this.setOpen(!this.open());
  }
  show(): void {
    this.setOpen(true);
  }
  close(): void {
    this.setOpen(false);
  }

  protected highlight(option: SelectOption): void {
    this.highlightedValue.set(option.disabled ? null : option.value);
  }

  protected choose(option: SelectOption): void {
    if (option.disabled) return;
    if (this.multiple()) {
      // Toggles, and keeps the list open: zag's closeOnSelect is !multiple.
      const current = this.values();
      this.setValues(
        current.includes(option.value)
          ? current.filter((v) => v !== option.value)
          : [...current, option.value],
      );
      return;
    }
    this.value.set(option.value);
    this.valueChange.emit(option.value);
    this.onChange(option.value);
    this.close();
  }

  protected removeValue(value: string): void {
    this.setValues(this.values().filter((v) => v !== value));
  }

  protected clearAll(): void {
    this.setValues([]);
    this.triggerElement()?.focus();
  }

  private setValues(next: string[]): void {
    this.values.set(next);
    this.onChange(next);
    flushNow(this.appRef);
  }

  /**
   * Space, Enter and the arrows open a closed select — the APG combobox keys —
   * and a typed letter chooses, without opening, the next option that starts
   * with it: zag's `selectMatchingItem`.
   *
   * With `multiple` a typed letter does nothing while closed, because zag
   * guards it with `not("multiple")`. Space is part of the search while one is
   * in progress, so "New J" can be typed out rather than opening at "New".
   */
  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.open()) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
      case "Enter":
        event.preventDefault();
        this.show();
        return;
      case " ":
        event.preventDefault();
        if (isTypingAhead(this.search)) this.chooseMatch(event.key);
        else this.show();
        return;
      default:
        if (!isTypeaheadKey(event)) return;
        event.preventDefault();
        this.chooseMatch(event.key);
    }
  }

  /** The closed half of type-ahead: the match becomes the value. */
  private chooseMatch(key: string): void {
    if (this.multiple()) return;
    const options = this.options();
    const match = typeahead(this.search, key, {
      items: options,
      current: options.findIndex((option) => option.value === this.value()),
      text: (option) => option.label,
      disabled: (option) => !!option.disabled,
    });
    if (!match || match.value === this.value()) return;
    this.value.set(match.value);
    this.valueChange.emit(match.value);
    this.onChange(match.value);
  }

  /**
   * The open list's keys. The arrows stop at the first and last options rather
   * than wrapping, because zag's `loopFocus` is off for a select (it is on for
   * a combobox); a typed letter highlights the next option that starts with it,
   * and Space extends a search in progress instead of choosing.
   */
  protected onListKeydown(event: KeyboardEvent): void {
    const options = this.options();
    const navigable = options.map((option) => ({ disabled: !!option.disabled }));
    const current = options.findIndex((option) => option.value === this.highlightedValue());

    // `from` is where the walk starts: the highlight for an arrow, and -1
    // ("nothing yet") for Home and End, which go to an end wherever it is.
    const move = (from: number, step: number) => {
      const next = options[moveHighlight(navigable, from, step, false)];
      if (next) this.highlightedValue.set(next.value);
      event.preventDefault();
    };

    switch (event.key) {
      case "ArrowDown":
        return move(current, 1);
      case "ArrowUp":
        return move(current, -1);
      case "Home":
        return move(-1, 1);
      case "End":
        return move(-1, -1);
      case "Enter":
      case " ": {
        // Space chooses as Enter does unless a search is in progress.
        if (event.key === " " && isTypingAhead(this.search)) return this.highlightMatch(event);
        event.preventDefault();
        const option = options[current];
        if (option) this.choose(option);
        return;
      }
      case "Tab":
        this.close();
        return;
      default:
        if (isTypeaheadKey(event)) this.highlightMatch(event);
        return;
    }
  }

  /** The open half of type-ahead: the match is highlighted, not chosen. */
  private highlightMatch(event: KeyboardEvent): void {
    event.preventDefault();
    const options = this.options();
    const match = typeahead(this.search, event.key, {
      items: options,
      current: options.findIndex((option) => option.value === this.highlightedValue()),
      text: (option) => option.label,
      disabled: (option) => !!option.disabled,
    });
    if (match) this.highlightedValue.set(match.value);
  }

  private triggerElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-part="trigger"]');
  }
  private contentElement(): HTMLElement | null {
    return (
      this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>(
        '[data-part="content"]',
      ) ?? null
    );
  }

  private setOpen(next: boolean): void {
    if (next && this.isDisabled()) return;
    this.open.set(next);
    if (next) pushLayer(this.document, this.layer);
    else removeLayer(this.layer);
    flushNow(this.appRef);
  }

  /**
   * Whether `sync` has run before. zag moves focus into the list as it opens,
   * on the transition (`setInitialFocus`), so a select open from the first
   * render leaves focus on the page (#380). `UioFloatingPanel`'s `settled` has
   * the whole story.
   */
  private settled = false;

  private sync(): void {
    const open = this.open();
    // Before the early return, so a select that starts closed opens on a
    // transition the first time it is clicked.
    const transition = this.settled;
    this.settled = true;
    if (open === this.applied) return;
    if (open) this.applyOpen(transition);
    else this.applyClose();
  }

  private applyOpen(transition: boolean): void {
    this.applied = true;
    const ref = this.anchored.overlayRef;
    if (!ref) return;
    this.surfaceView?.detectChanges();
    const trigger = this.triggerElement();
    if (trigger) this.anchored.follow(trigger, () => this.sizeToTrigger());
    this.anchored.reposition();
    raiseSurface(ref);
    setSurfaceInteractive(ref, true);
    // Ark opens on the current selection when there is one, and on nothing when
    // there is not — which is why a fresh select reports no `aria-activedescendant`.
    // With multiple, zag's highlightFirstSelectedItem: the first chosen value
    // in list order, not in the order it was chosen.
    this.highlightedValue.set(
      this.multiple()
        ? (this.options().find((option) => this.values().includes(option.value))?.value ?? null)
        : (this.chosen()?.value ?? null),
    );
    if (transition) this.contentElement()?.focus({ preventScroll: true });
    pushLayer(this.document, this.layer);
  }

  private applyClose(): void {
    this.applied = false;
    this.anchored.unfollow();
    removeLayer(this.layer);
    this.highlightedValue.set(null);
    this.surfaceView?.detectChanges();
    const ref = this.anchored.overlayRef;
    if (ref) setSurfaceInteractive(ref, false);
    restoreFocus(this.triggerElement());
  }

  /**
   * `.select-popup` is `width: var(--reference-width)` — zag measures the trigger
   * and publishes it on the positioner. Nothing in the CDK does, so the popup
   * would be `width: auto` and narrower than the control it belongs to.
   */
  private sizeToTrigger(): void {
    const trigger = this.triggerElement();
    const positioner = this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>(
      '[data-part="positioner"]',
    );
    if (trigger && positioner) {
      positioner.style.setProperty("--reference-width", `${trigger.offsetWidth}px`);
    }
  }

  protected onTouched: () => void = () => {};
  private onChange: (value: string | string[]) => void = () => {};

  /**
   * A form reset brings back the starting choice, or choices, and reports
   * them as a pick would. Back to no choice, a form control hears `null`, and
   * there is no `valueChange`, as in the other three libraries.
   */
  protected readonly formResetTracker = formReset(
    () => ({ one: this.value(), many: this.values() }),
    (start) => {
      if (this.multiple()) {
        if (!sameValue(this.values(), start.many)) this.setValues(start.many);
        return;
      }
      if (this.value() === start.one) return;
      this.value.set(start.one);
      if (start.one === undefined) (this.onChange as (value: string | null) => void)(null);
      else {
        this.valueChange.emit(start.one);
        this.onChange(start.one);
      }
      flushNow(this.appRef);
    },
  );

  writeValue(value: string | string[] | null): void {
    if (this.multiple()) this.values.set(Array.isArray(value) ? value : []);
    else this.value.set((value as string | null) ?? undefined);
  }
  registerOnChange(fn: (value: string | string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
