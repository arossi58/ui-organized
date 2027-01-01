import { isPlatformServer } from "@angular/common";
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
  PLATFORM_ID,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  type Signal,
  afterNextRender,
  afterRenderEffect,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { clsx } from "clsx";
import {
  COMBOBOX_LIMIT,
  CONTROL_ICON_SIZE,
  comboboxFieldStyles,
  comboboxTextOnLeave,
  createContains,
  limitMatches,
  measureTagRow,
  tagStyles,
  type ControlSize,
  type FormValue,
  isComposingKey,
} from "@ui-organized/core";
import { UioPart, stateFlag } from "../part.js";
import { nextMachineId } from "../part-ids.js";
import { UioFieldContext } from "../field/field-context.js";
import { UioFieldError } from "../field-error/field-error.js";
import { UioIcon } from "../icons/icon.js";
import { AnchoredSurface } from "../overlay/anchored.js";
import { anchoredPositions } from "../overlay/anchor.js";
import { pushLayer, removeLayer, type DismissibleLayer } from "../overlay/dismiss.js";
import { flushNow } from "../overlay/flush.js";
import { applySurfaceStacking, raiseSurface, setSurfaceInteractive } from "../overlay/surface.js";
import { glyph } from "../icons/glyph.js";
import { createLiveRegion, isApplePlatform, type LiveRegion } from "../live-region.js";
import { trackFocusModality } from "@ui-organized/core/focus-modality";
import { formReset, sameValue } from "../form-reset.js";

/** zag's `RESULTS_ANNOUNCEMENT_DELAY`, in milliseconds. */
const RESULTS_ANNOUNCEMENT_DELAY = 1000;

export type ComboboxSize = ControlSize;

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * A text box that filters a list, and the list it filters.
 *
 * ```html
 * <div uioCombobox label="Fruit" [options]="fruit" formControlName="fruit"></div>
 * ```
 *
 * ── Three things this is not ────────────────────────────────────────────────
 *
 * **Not a Select with a text box.** The input is the control: it takes focus, it
 * takes the field's id, and it is what `aria-activedescendant` is written on.
 * The popup never takes focus at all — which is why its `pointerdown` is
 * cancelled, so that clicking an option cannot blur the input and close the
 * thing being clicked.
 *
 * **Not filtered by Ark.** Zag's combobox machine holds a collection and does
 * not narrow it; every library here mirrors the input text and rebuilds the
 * list itself. The comparison is a locale-aware substring match — a
 * `search`-usage `Intl.Collator` at base sensitivity — so "cafe" finds "Café"
 * and "APPLE" finds "Apple" in every locale, which `toLowerCase().includes()`
 * does in none of them.
 *
 * **Not the same navigation as `UioListbox`.** `loopFocus` is on here, so
 * ArrowDown past the last option wraps to the first. The listbox's does not.
 * They look like the same list and Ark configures them differently.
 *
 * ── The one that will surprise you ──────────────────────────────────────────
 *
 * The filter is not the input's text but every *change* to it: the other three
 * filter on Ark's `onInputValueChange`, which zag fires for each change and not
 * for the text a combobox starts with. So the label a combobox opens with
 * filters nothing (#217), while choosing an option writes its label as a change
 * — and a combobox reopened after a choice shows only the chosen option. That is
 * Ark's behaviour in all three, verified in the browser, and not a bug in this
 * port. Anything that "fixed" it here would make Angular the odd one out.
 *
 * ── Multiple ────────────────────────────────────────────────────────────────
 *
 * `multiple` puts the chosen values on `values`, a model of its own, as
 * tags before the text box. Picking toggles a value, clears the query and keeps
 * the list open; Backspace in an empty box removes the last value. The text box
 * holds the query, so the values are submitted as one hidden input each under
 * `name`, disabled with the field. The browser never validates a hidden input,
 * so with nothing chosen a `required` one marks the text box itself required,
 * and leaving the box empties the query: an empty box is then exactly "nothing
 * chosen".
 *
 * ── Leaving the box ─────────────────────────────────────────────────────────
 *
 * The box submits its text, so leaving it puts back the chosen option's label,
 * or empties it when nothing is chosen (`comboboxTextOnLeave` in core). Text
 * that isn't an option was otherwise sent as if it were one (#325).
 *
 * ── The Angular-specific win ────────────────────────────────────────────────
 *
 * `ControlValueAccessor`, so `[(ngModel)]` and Reactive Forms both drive it,
 * including `control.disable()` reaching every part's `data-disabled`.
 */
/**
 * The room beyond the tag row's own width that its tags may use. The row is
 * only as wide as its tags and the text box after it takes the rest of the
 * line, so the box's width above its minimum is the row's too; the row's own
 * padding is not. See `measureTagRow` in core.
 */
function tagRowExtra(row: HTMLElement): number {
  const style = getComputedStyle(row);
  const padding =
    (Number.parseFloat(style.paddingInlineStart) || 0) + (Number.parseFloat(style.paddingInlineEnd) || 0);
  const next = row.nextElementSibling;
  if (!(next instanceof HTMLElement)) return -padding;
  const min = Number.parseFloat(getComputedStyle(next).minWidth) || 0;
  return Math.max(0, next.getBoundingClientRect().width - min) - padding;
}

@Component({
  selector: "div[uioCombobox]",
  standalone: true,
  exportAs: "uioCombobox",
  imports: [UioIcon, UioFieldError],
  providers: [
    UioFieldContext,
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioCombobox), multi: true },
  ],
  template: `
    <!--
      Ark's Combobox.Root renders a wrapping <div>; display: contents on
      .combobox-field__root keeps the label, control and helper as direct flex
      children of the field.
    -->
    <div
      class="combobox-field__root"
      data-scope="combobox"
      data-part="root"
      [id]="comboboxId"
      [attr.data-invalid]="flag(invalid())"
    >
      @if (label(); as text) {
        <!--
          The label is a Combobox part carrying the *field's* id, because that is
          what the input's for and the listbox's aria-labelledby both name.
        -->
        <label
          class="field__label"
          data-scope="combobox"
          data-part="label"
          [id]="field.partId('label')"
          [attr.for]="field.controlId"
          [attr.data-focus]="flag(focused())"
          [attr.data-invalid]="flag(invalid())"
          [attr.data-disabled]="flag(isDisabled())"
          [attr.data-required]="flag(required())"
          >{{ text }}@if (required()) {<span class="field__required" aria-hidden="true"></span>}</label
        >
      }
      <div
        class="combobox-field__control"
        data-scope="combobox"
        data-part="control"
        [id]="partId('control')"
        [attr.data-state]="openState()"
        [attr.data-focus]="flag(focused())"
        [attr.data-invalid]="flag(invalid())"
        [attr.data-disabled]="flag(isDisabled())"
      >
        @if (multiple() && chosenOptions().length) {
          <!--
            pointerdown is cancelled on each remove button so focus stays in the
            text box, as zag does for its clear button.
          -->
          <div #tagRow class="combobox-field__tags">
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
                ><span uioIcon [name]="glyph('close')" [size]="12"></span></button
              ></span>
            }
            @if (more() > 0) {
              <span [class]="TAG_MORE"><span class="tag__label">+{{ more() }}</span></span>
            }
          </div>
        }
        <input
          class="field__control combobox-field__input"
          data-scope="combobox"
          data-part="input"
          type="text"
          role="combobox"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          aria-autocomplete="list"
          [id]="field.controlId"
          [value]="inputValue()"
          [attr.placeholder]="multiple() && values().length ? null : placeholder()"
          [attr.name]="multiple() || formValue() === 'data' ? null : name()"
          [attr.required]="required() && !(multiple() && values().length) ? '' : null"
          [attr.aria-required]="multiple() && required() ? 'true' : null"
          [disabled]="isDisabled()"
          [attr.aria-controls]="partId('content')"
          [attr.aria-expanded]="open() ? 'true' : 'false'"
          [attr.aria-activedescendant]="activeDescendant()"
          [attr.aria-invalid]="invalid() ? 'true' : null"
          [attr.aria-describedby]="field.describedBy()"
          [attr.data-state]="openState()"
          [attr.data-invalid]="flag(invalid())"
          (input)="onInput($event)"
          (keydown)="onInputKeydown($event)"
          (focus)="focused.set(true)"
          (blur)="onInputBlur()"
        />
        @if (multiple()) {
          <button
            class="combobox-field__clear"
            data-scope="combobox"
            data-part="clear-trigger"
            type="button"
            tabindex="-1"
            [id]="partId('clear-btn')"
            [attr.aria-label]="clearLabel()"
            [attr.aria-controls]="field.controlId"
            [attr.hidden]="values().length ? null : ''"
            [attr.data-invalid]="flag(invalid())"
            [disabled]="isDisabled()"
            (pointerdown)="$event.preventDefault()"
            (click)="clearAll()"
          >
            <span uioIcon [name]="glyph('close')" [size]="16"></span>
          </button>
        }
        <!--
          tabindex="-1": the input is the tab stop, and a second one beside it
          would make every combobox in a form take two Tabs to leave.
        -->
        <button
          class="combobox-field__trigger"
          data-scope="combobox"
          data-part="trigger"
          type="button"
          tabindex="-1"
          aria-haspopup="listbox"
          aria-label="Toggle options"
          [id]="partId('toggle-btn')"
          [attr.aria-expanded]="open() ? 'true' : 'false'"
          [attr.aria-controls]="open() ? partId('content') : null"
          [attr.data-state]="openState()"
          [attr.data-invalid]="flag(invalid())"
          [attr.data-disabled]="flag(isDisabled())"
          [disabled]="isDisabled()"
          (pointerdown)="onTriggerPointerDown($event)"
          (click)="toggle()"
        >
          <span uioIcon [name]="glyph('chevron-down')" [size]="iconSize()"></span>
        </button>
      </div>
      @if (multiple() && name()) {
        @for (v of values(); track v) {
          <input type="hidden" [attr.name]="name()" [attr.value]="v" [disabled]="isDisabled()" />
        }
      }
      <!-- formValue "data": the chosen option's value, or empty for none. The input keeps required. -->
      @if (!multiple() && formValue() === "data" && name()) {
        <input type="hidden" [attr.name]="name()" [value]="value() ?? ''" [disabled]="isDisabled()" />
      }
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
        class="combobox-positioner"
        data-scope="combobox"
        data-part="positioner"
        [id]="partId('popper')"
      >
        <div
          class="combobox-popup"
          data-scope="combobox"
          data-part="content"
          role="listbox"
          tabindex="-1"
          [id]="partId('content')"
          [attr.data-state]="openState()"
          [attr.hidden]="open() ? null : ''"
          [attr.data-placement]="anchored.placement()"
          [attr.data-side]="anchored.side()"
          [attr.aria-labelledby]="field.partId('label')"
          [attr.aria-multiselectable]="multiple() ? 'true' : null"
          [attr.data-empty]="flag(!matches().length)"
          (pointerdown)="$event.preventDefault()"
        >
          <!--
            Ark renders the Empty part only when nothing matched, and renders it
            before the items — so the two can never be on screen together.
          -->
          @if (!matches().length) {
            <div
              class="combobox-popup__empty text-default-body-medium"
              data-scope="combobox"
              data-part="empty"
              role="presentation"
            >
              {{ emptyMessage() }}
            </div>
          }
          @for (option of matches(); track option.value) {
            <div
              class="combobox-popup__item text-default-body-large"
              data-scope="combobox"
              data-part="item"
              role="option"
              tabindex="-1"
              [id]="optionId(option.value)"
              [attr.data-value]="option.value"
              [attr.data-state]="isChosen(option.value) ? 'checked' : 'unchecked'"
              [attr.aria-selected]="isChosen(option.value) ? 'true' : 'false'"
              [attr.data-highlighted]="flag(highlightedValue() === option.value)"
              [attr.data-disabled]="flag(!!option.disabled)"
              [attr.aria-disabled]="option.disabled ? 'true' : null"
              (click)="choose(option)"
              (pointermove)="highlight(option)"
            >
              <span class="combobox-popup__item-label">{{ option.label }}</span>
              <div
                class="combobox-popup__item-indicator"
                data-scope="combobox"
                data-part="item-indicator"
                aria-hidden="true"
                [attr.data-state]="isChosen(option.value) ? 'checked' : 'unchecked'"
                [attr.hidden]="isChosen(option.value) ? null : ''"
              >
                <span uioIcon [name]="glyph('check')" [size]="iconSize()"></span>
              </div>
            </div>
          }
          @if (limited().more) {
            <div class="combobox-popup__more text-default-body-medium" role="presentation">
              {{ moreMessage() }}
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
export class UioCombobox
  extends UioPart
  implements OnInit, AfterViewInit, OnDestroy, ControlValueAccessor
{
  /** Pointer vs keyboard, read by the field CSS for a quiet focus state on click. */
  protected readonly focusModalityTracker = afterNextRender(() => trackFocusModality());

  protected readonly glyph = glyph;
  readonly scope = "field";
  readonly part = "root";

  readonly options = input<readonly ComboboxOption[]>([]);
  readonly value = model<string | undefined>(undefined);
  readonly open = model(false);
  readonly label = input<string | undefined>(undefined);
  readonly placeholder = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows a message; `true` marks the field invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  readonly size = input<ComboboxSize>("md");
  readonly name = input<string | undefined>(undefined);
  /**
   * What the form receives on submit. "text", the default, sends what the input
   * shows, the chosen option's label ("Canada"); "data" sends the option's
   * value ("ca"), or an empty value for none. Multiple mode always sends one
   * value per choice. "data" becomes the default in 7.0.
   */
  readonly formValue = input<FormValue>("text");
  readonly required = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input("No results found.");
  /**
   * The most matches the list draws at once. Past it, the list ends with
   * `moreMessage` and typing narrows the rest; a chosen option is drawn even
   * when it falls past the cap. `Infinity` draws every match, which slows
   * opening once there are thousands. For lists that large, filter on the
   * server instead.
   *
   * Both defaults are written out, rather than read from core's
   * `COMBOBOX_LIMIT` and `COMBOBOX_MORE_MESSAGE`, so the manifest shows the
   * values; the specs that render with neither set hold them to core's.
   */
  readonly limit = input(100, {
    transform: (value: number | string | undefined) => numberAttribute(value, COMBOBOX_LIMIT),
  });
  /** The row after a capped list, shown while some matches are not drawn. */
  readonly moreMessage = input("Keep typing to see more results.");
  /** Any number of choices. See "Multiple" in the class comment. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** With `multiple`: the chosen values. */
  readonly values = model<string[]>([]);
  /** With `multiple`: the clear-all button's accessible name. */
  readonly clearLabel = input("Clear all");
  readonly valueChange = output<string>();
  readonly openChange = output<boolean>();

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
   * — open and closed belong to the control, the input, the trigger and the
   * popup, which are four elements further in.
   */
  protected readonly openState = computed(() => (this.open() ? "open" : "closed"));

  readonly machine = nextMachineId();
  readonly anchored = new AnchoredSurface(inject(Overlay));
  protected readonly field = inject(UioFieldContext);

  /** The text in the box. */
  protected readonly inputValue = signal("");
  /**
   * The filter: the box's text as of its last change, which the label it starts
   * with is not. See the class comment. Written with `inputValue` through
   * `setText`, except by that first sync.
   */
  private readonly query = signal("");
  /** Named `highlightedValue` because `UioPart.highlighted` is this element's own state. */
  protected readonly highlightedValue = signal<string | null>(null);
  protected readonly focused = signal(false);

  protected readonly flag = stateFlag;
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size()]);
  protected readonly hostClass = computed(() => clsx(comboboxFieldStyles({ size: this.size() })));
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  /** An error replaces the helper text rather than stacking under it. */
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.invalid());

  /**
   * Core's `createContains`: a `search`-usage collator at base sensitivity,
   * built once, so case and accents are ignored and "cafe" finds "Café". It
   * is zag's `contains`, and CommandMenu filters with the same function.
   */
  private readonly contains = createContains();

  /** Every option the query matches. An empty query matches everything, unfiltered. */
  private readonly filtered = computed(() => {
    const query = this.query().trim();
    if (!query.length) return this.options();
    return this.options().filter((option) => this.contains(option.label, query));
  });

  /**
   * The first `limit` matches, plus a chosen one past them (see `limitMatches`
   * in core): what the other three hand zag as its collection.
   */
  protected readonly limited = computed(() =>
    limitMatches(
      this.filtered(),
      this.limit(),
      this.multiple() ? this.values() : this.value() != null ? [this.value()!] : [],
    ),
  );

  /** The options on screen, which the arrow keys walk and the count announces. */
  protected readonly matches = computed(() => this.limited().items);

  protected readonly activeDescendant = computed(() => {
    const value = this.highlightedValue();
    return value === null ? null : this.optionId(value);
  });

  /**
   * The chosen option's label, or `undefined` until an option with that value
   * is in the list. A `computed` only notifies when its result changes, so a
   * list rebuilt with the same labels in it is not a change here.
   */
  private readonly chosenLabel = computed(() => {
    const value = this.value();
    return this.options().find((option) => option.value === value)?.label;
  });

  /** With `multiple`: the chosen options, in the order they were chosen. */
  protected readonly chosenOptions = computed(() =>
    this.values()
      .map((v) => this.options().find((option) => option.value === v))
      .filter((option): option is ComboboxOption => option != null),
  );
  /** How many tags fit on the line; null until there is layout to measure. */
  private readonly fits = signal<number | null>(null);
  protected readonly shown = computed(() => this.fits() ?? this.chosenOptions().length);
  protected readonly more = computed(() => this.chosenOptions().length - this.shown());
  protected readonly TAG = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });
  protected readonly TAG_MORE = clsx(this.TAG, "combobox-field__tag-more");
  @ViewChild("tagRow") private tagRow?: ElementRef<HTMLElement>;
  private tagObserver?: ResizeObserver;

  @ViewChild("surface", { static: true }) private surface!: TemplateRef<unknown>;
  @ViewChild("anchor", { read: ViewContainerRef, static: true }) private anchor!: ViewContainerRef;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  private surfaceView?: EmbeddedViewRef<unknown>;
  private applied = false;
  /**
   * zag's two announcers, alive while the list is open: the highlighted option
   * (assertive, Apple platforms only) and the result count (polite). See
   * `live-region.ts`.
   *
   * Browser only, as zag's are, which it starts in an effect. On the server a
   * combobox open from the start threw building them, since the server's
   * elements have no `dataset`, and took the rest of the server's render with
   * it, the field's accessible name included (#375). The browser renders the
   * control afresh (it skips hydration) and opens them then.
   */
  private liveRegion?: LiveRegion;
  private resultsRegion?: LiveRegion;

  private readonly layer: DismissibleLayer = {
    surface: () => this.contentElement(),
    trigger: () => this.controlElement(),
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
    /**
     * The box shows the chosen option's label — including when a form writes the
     * value, which is the path `writeValue` takes.
     *
     * Tracks `value` alone. Reading `options` here as well would re-run on every
     * list change and wipe whatever the user was halfway through typing, which
     * is exactly what happens to a combobox whose options are loaded as you
     * type.
     */
    let initial = true;
    effect(() => {
      const value = this.value();
      untracked(() => {
        const label = this.options().find((option) => option.value === value)?.label ?? "";
        // The text it starts with is not a change, so it filters nothing (#217).
        if (initial) this.inputValue.set(label);
        else this.setText(label);
        initial = false;
      });
    });
    /**
     * …and once the options holding that value arrive, if they came after it.
     *
     * The effect above runs when the value is set, and a value set before a
     * fetched list has landed finds nothing to show — an empty box with the
     * placeholder over a perfectly good selection, and nothing that ever looks
     * again. This one tracks the chosen *label*, which changes once, from
     * `undefined` to the string, rather than the list, which changes on every
     * refetch.
     *
     * Only into an empty, closed box, so it cannot overwrite a query: typing
     * opens the popup, and text in a closed box was put there on purpose. Ark's
     * three libraries had the same gap for their own reason, and close it with
     * the same rule — see `SelectedLabelSync` in each.
     */
    effect(() => {
      const label = this.chosenLabel();
      untracked(() => {
        if (!label || this.open() || this.inputValue() !== "") return;
        this.setText(label);
      });
    });
    effect(() => {
      this.open();
      untracked(() => this.sync());
    });
    /**
     * zag's `announceHighlightedItem`: on Apple platforms, where VoiceOver does
     * not reliably read an `aria-activedescendant` change, the option that has
     * just been highlighted is spoken, with ", selected" when it is chosen.
     */
    effect(() => {
      const value = this.highlightedValue();
      untracked(() => {
        if (value == null || !isApplePlatform(this.document.defaultView?.navigator)) return;
        const option = this.options().find((candidate) => candidate.value === value);
        if (!option) return;
        this.liveRegion?.announce(
          this.isChosen(value) ? `${option.label}, selected` : option.label,
        );
      });
    });
    /**
     * zag's `announceResults`: how many options the query left, a second after
     * the last change to the query or the list, so it is said once typing
     * pauses rather than on every key.
     */
    effect(() => {
      this.inputValue();
      const count = this.matches().length;
      untracked(() =>
        this.resultsRegion?.announce(
          count === 0 ? "No results" : count === 1 ? "1 result" : `${count} results`,
          RESULTS_ANNOUNCEMENT_DELAY,
        ),
      );
    });
    // Re-measure the tag row after the selection changes and whenever it resizes.
    afterRenderEffect(() => {
      this.chosenOptions();
      const row = this.tagRow?.nativeElement;
      this.tagObserver?.disconnect();
      if (!row) return;
      const measure = () =>
        this.fits.set(
          measureTagRow(row, Number.parseFloat(getComputedStyle(row).columnGap) || 0, tagRowExtra(row)),
        );
      measure();
      if (typeof ResizeObserver === "undefined") return;
      this.tagObserver = new ResizeObserver(measure);
      this.tagObserver.observe(row);
      for (const tag of row.querySelectorAll(":scope > [data-tag]")) this.tagObserver.observe(tag);
      // The text box after the row: when the field resizes, it is what changes.
      if (row.nextElementSibling) this.tagObserver.observe(row.nextElementSibling);
    });
  }

  get comboboxId(): string {
    return `combobox:${this.machine}`;
  }
  partId(part: string): string {
    return `combobox:${this.machine}:${part}`;
  }
  /** Ark's option ids carry the value, so two comboboxes on a page cannot collide. */
  optionId(value: string): string {
    return this.partId(`option:${value}`);
  }

  /** See `UioSelect.ngOnInit` for why the overlay is created this early. */
  ngOnInit(): void {
    const ref = this.anchored.create(
      this.controlElement() ?? this.host.nativeElement,
      // Ark positions the popup bottom-start with a 4px gutter, against the
      // *control* rather than the trigger — the popup is as wide as the whole
      // field, not as wide as the chevron.
      anchoredPositions("bottom", "start", 4),
    );
    this.surfaceView = ref.attach(
      new TemplatePortal(this.surface, this.anchor),
    ) as EmbeddedViewRef<unknown>;
    applySurfaceStacking(ref);
    setSurfaceInteractive(ref, false);
  }

  ngAfterViewInit(): void {
    const control = this.controlElement();
    if (control) this.anchored.setAnchor(control);
  }

  ngOnDestroy(): void {
    this.tagObserver?.disconnect();
    this.stopAnnouncing();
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

  protected isChosen(value: string): boolean {
    return this.multiple() ? this.values().includes(value) : this.value() === value;
  }

  protected highlight(option: ComboboxOption): void {
    if (option.disabled) return;
    this.highlightedValue.set(option.value);
  }

  protected choose(option: ComboboxOption): void {
    if (option.disabled) return;
    if (this.multiple()) {
      // Toggles, clears the query and keeps the list open: zag's
      // selectionBehavior "clear" with closeOnSelect off.
      const current = this.values();
      this.setText("");
      this.setValues(
        current.includes(option.value)
          ? current.filter((v) => v !== option.value)
          : [...current, option.value],
      );
      this.refresh();
      return;
    }
    this.value.set(option.value);
    this.setText(option.label);
    this.valueChange.emit(option.value);
    this.onChange(option.value);
    this.close();
  }

  protected removeValue(value: string): void {
    this.setValues(this.values().filter((v) => v !== value));
    if (this.open()) this.refresh();
  }

  /** zag's VALUE.CLEAR: empties the box and the values, closes, focuses the box. */
  protected clearAll(): void {
    this.setText("");
    this.setValues([]);
    this.close();
    this.inputElement()?.focus({ preventScroll: true });
  }

  /** A change to the box's text, which is a change to the filter too. */
  private setText(text: string): void {
    this.inputValue.set(text);
    this.query.set(text);
  }

  private setValues(next: string[]): void {
    this.values.set(next);
    this.onChange(next);
    flushNow(this.appRef);
  }

  /**
   * Focus the input *instead of* the trigger.
   *
   * The trigger is not a tab stop, so a click on it would otherwise leave focus
   * wherever it was — and every keystroke after opening the popup would go
   * somewhere else. Cancelling the pointerdown is what stops the browser giving
   * the button focus in the first place.
   */
  protected onTriggerPointerDown(event: PointerEvent): void {
    if (this.isDisabled()) return;
    event.preventDefault();
    this.inputElement()?.focus({ preventScroll: true });
  }

  protected onInput(event: Event): void {
    this.setText((event.target as HTMLInputElement).value);
    // Typing opens: `openOnChange` is on, and a filtered list nobody can see is
    // the one state this control must never be in.
    if (!this.open()) this.show();
    else this.refresh();
    // A highlight on an option that has just been filtered out would name an
    // element that is no longer there.
    if (!this.matches().some((option) => option.value === this.highlightedValue())) {
      this.highlightedValue.set(null);
    }
  }

  protected onInputBlur(): void {
    this.focused.set(false);
    this.close();
    const value = this.value();
    const text = comboboxTextOnLeave({
      text: this.inputValue(),
      values: this.multiple() ? this.values() : value != null ? [value] : [],
      options: this.options(),
      multiple: this.multiple(),
    });
    if (text !== null) this.setText(text);
    this.onTouched();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    // Keys that accept or drop a word being composed (Japanese, Chinese,
    // Korean) are the IME's, as zag leaves them.
    if (isComposingKey(event)) return;
    const options = this.matches();
    const current = options.findIndex((option) => option.value === this.highlightedValue());

    const move = (step: number) => {
      event.preventDefault();
      if (!this.open()) {
        // `openOnKeyPress` — an arrow on a closed combobox opens it rather than
        // moving a highlight nobody can see.
        this.show();
        return;
      }
      // Navigating is no longer suggesting, so a pending count is dropped, as
      // zag drops it on leaving that state.
      this.resultsRegion?.cancel();
      const next = this.step(options, current, step);
      if (next) this.highlightedValue.set(next.value);
      this.refresh();
    };

    switch (event.key) {
      case "ArrowDown":
        return move(1);
      case "ArrowUp":
        return move(-1);
      case "Home":
      case "End": {
        if (!this.open()) return;
        event.preventDefault();
        // From "nothing highlighted", one step forward is the first option and
        // one step back is the last — so both ends come out of the same walk.
        const edge = this.step(options, -1, event.key === "Home" ? 1 : -1);
        if (edge) this.highlightedValue.set(edge.value);
        return this.refresh();
      }
      case "Enter": {
        const option = options[current];
        if (!this.open() || !option) return;
        event.preventDefault();
        return this.choose(option);
      }
      case "Escape": {
        if (!this.open()) return;
        event.preventDefault();
        return this.close();
      }
      case "Backspace": {
        // Ours, not zag's: an empty box gives Backspace nothing to delete, so it
        // removes the last value instead. React, Svelte and Vue do the same.
        const last = this.values()[this.values().length - 1];
        if (!this.multiple() || this.inputValue() !== "" || last == null) return;
        return this.removeValue(last);
      }
      default:
        return;
    }
  }

  /**
   * The next selectable option, wrapping at both ends.
   *
   * `loopFocus` is on for a combobox and off for a listbox — see the class
   * comment. `current` of -1 means nothing is highlighted, which is the state
   * the popup opens in, so the first ArrowDown lands on the first option and the
   * first ArrowUp on the last.
   */
  private step(
    options: readonly ComboboxOption[],
    current: number,
    step: number,
  ): ComboboxOption | undefined {
    if (!options.length) return undefined;
    // Nothing highlighted starts the walk *outside* the list, on the side the
    // step is coming from, so +1 lands on the first option and -1 on the last.
    let index = current === -1 ? (step > 0 ? -1 : 0) : current;
    for (let attempt = 0; attempt < options.length; attempt++) {
      index = (index + step + options.length) % options.length;
      const option = options[index];
      if (option && !option.disabled) return option;
    }
    return undefined;
  }

  private inputElement(): HTMLInputElement | null {
    return this.host.nativeElement.querySelector<HTMLInputElement>('[data-part="input"]');
  }
  private controlElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-part="control"]');
  }
  private contentElement(): HTMLElement | null {
    return (
      this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>('[data-part="content"]') ??
      null
    );
  }

  private setOpen(next: boolean): void {
    if (next && this.isDisabled()) return;
    if (next === this.open()) return;
    this.open.set(next);
    this.openChange.emit(next);
    flushNow(this.appRef);
  }

  private sync(): void {
    const open = this.open();
    if (open === this.applied) return;
    if (open) this.applyOpen();
    else this.applyClose();
  }

  private applyOpen(): void {
    this.applied = true;
    const root = this.host.nativeElement.querySelector<HTMLElement>('[data-part="root"]');
    if (root && !this.server) {
      this.liveRegion = createLiveRegion(root, "assertive");
      this.resultsRegion = createLiveRegion(root, "polite");
    }
    const ref = this.anchored.overlayRef;
    if (!ref) return;
    // Ark opens on the current selection when there is one, and on nothing when
    // there is not — which is why a fresh combobox reports no active descendant.
    // With multiple, zag's highlightFirstSelectedItem: the first chosen value
    // in list order, not in the order it was chosen.
    this.highlightedValue.set(
      this.multiple()
        ? (this.matches().find((option) => this.values().includes(option.value))?.value ?? null)
        : (this.value() ?? null),
    );
    this.surfaceView?.detectChanges();
    const control = this.controlElement();
    if (control) this.anchored.follow(control, () => this.sizeToControl());
    this.anchored.reposition();
    raiseSurface(ref);
    setSurfaceInteractive(ref, true);
    pushLayer(this.document, this.layer);
  }

  private applyClose(): void {
    this.applied = false;
    this.anchored.unfollow();
    this.stopAnnouncing();
    removeLayer(this.layer);
    this.highlightedValue.set(null);
    this.surfaceView?.detectChanges();
    const ref = this.anchored.overlayRef;
    if (ref) setSurfaceInteractive(ref, false);
  }

  private stopAnnouncing(): void {
    this.liveRegion?.destroy();
    this.resultsRegion?.destroy();
    this.liveRegion = undefined;
    this.resultsRegion = undefined;
  }

  /** Re-render the portalled view and re-place it, which filtering both needs. */
  private refresh(): void {
    this.surfaceView?.detectChanges();
    this.anchored.reposition();
  }

  /**
   * `.combobox-popup` is `width: var(--reference-width)` — zag measures the
   * control and publishes it on the positioner. Nothing in the CDK does, so the
   * popup would be `width: auto` and narrower than the field it belongs to.
   */
  private sizeToControl(): void {
    const control = this.controlElement();
    const positioner = this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>(
      '[data-part="positioner"]',
    );
    if (control && positioner) {
      positioner.style.setProperty("--reference-width", `${control.offsetWidth}px`);
    }
  }

  protected onTouched: () => void = () => {};
  private onChange: (value: string | string[]) => void = () => {};

  /** A string, or with `multiple` an array of them. */
  /**
   * A form reset brings back the starting choice, or choices, and in single
   * mode its label in the box, reported as a pick would be. Back to no
   * choice, a form control hears `null`, and there is no `valueChange`.
   */
  protected readonly formResetTracker = formReset(
    () => ({ one: this.value(), many: this.values() }),
    (start) => {
      if (this.multiple()) {
        if (this.inputValue() !== "") this.setText("");
        if (!sameValue(this.values(), start.many)) this.setValues(start.many);
        return;
      }
      const text = this.options().find((option) => option.value === start.one)?.label ?? "";
      if (this.value() === start.one && this.inputValue() === text) return;
      this.setText(text);
      if (this.value() !== start.one) {
        this.value.set(start.one);
        if (start.one === undefined) (this.onChange as (value: string | null) => void)(null);
        else {
          this.valueChange.emit(start.one);
          this.onChange(start.one);
        }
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
