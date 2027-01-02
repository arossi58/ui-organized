import { Overlay } from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import { NgTemplateOutlet } from "@angular/common";
import {
  ApplicationRef,
  Component,
  DOCUMENT,
  ElementRef,
  EmbeddedViewRef,
  LOCALE_ID,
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
  signal,
  untracked,
  type Signal,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  addDays,
  clampYMD,
  compareYMD,
  datePickerStyles,
  isSameMonth,
  isSameYMD,
  isWithin,
  logicalKey,
  measureTagRow,
  monthLabel,
  parseISODate,
  passFocus,
  startOfMonth,
  tagStyles,
  toISODate,
  todayYMD,
  ymdToDate,
  dateFormValues,
  firstDayOfWeek,
  formatTypedDate,
  isWeekendDay,
  readTypedDate,
  typedDatePlaceholder,
  type ControlSize,
  type DatePickerVariants,
  type FormValue,
  type YMD,
} from "@ui-organized/core";
import { injectDirection } from "../direction.js";
import { UioFieldError } from "../field-error/field-error.js";
import { UioIcon } from "../icons/icon.js";
import { AnchoredSurface } from "../overlay/anchored.js";
import { anchoredPositions } from "../overlay/anchor.js";
import { pushLayer, removeLayer, type DismissibleLayer } from "../overlay/dismiss.js";
import { flushNow } from "../overlay/flush.js";
import { restoreFocus } from "../overlay/focus.js";
import { applySurfaceStacking, raiseSurface, setSurfaceInteractive } from "../overlay/surface.js";
import { VISUALLY_HIDDEN_INPUT, nextMachineId } from "../part-ids.js";
import { UioPart, stateFlag } from "../part.js";
import {
  adjustPage,
  datePickerWeeks,
  followFocus,
  shiftMonths,
  turnPage,
  visibleEnd,
  type VisiblePage,
} from "./date-picker-grid.js";
import { glyph } from "../icons/glyph.js";
import { formReset, sameValue } from "../form-reset.js";

export type DatePickerSize = NonNullable<DatePickerVariants["size"]>;
export type DatePickerVariant = NonNullable<DatePickerVariants["variant"]>;
export type DatePickerSelectionMode = "single" | "multiple" | "range";

/** Weekday header and navigation glyphs stay one step below the cell text. */
const NAV_ICON_SIZE = 16;

/** Ark's DatePicker anchors its popup bottom-start with a 4px gutter. */
const POPUP_GUTTER = 4;

/** Parked off-screen while closed, exactly as zag parks its positioner. */
const PARKED = "translate3d(0px, -100vh, 0px)";

/** One day in the grid, with every attribute already decided. See `DayCell`. */
interface DayCell {
  ymd: YMD;
  value: string;
  day: number;
  /**
   * Whether the day can be picked, as a boolean. `selectable` below is the
   * attribute value, and `stateFlag(true)` is `""`, which is falsy: a check on
   * it refused every day (#303).
   */
  pickable: boolean;
  ariaLabel: string;
  ariaDisabled: "true" | null;
  ariaSelected: "true" | "false";
  ariaInvalid: "true" | null;
  disabled: "" | null;
  selectable: "" | null;
  selected: "" | null;
  unavailable: "" | null;
  outsideRange: "" | null;
  weekend: "" | null;
  today: "" | null;
  focus: "" | null;
  rangeStart: "" | null;
  rangeEnd: "" | null;
  inRange: "" | null;
  tabIndex: number;
}

interface Weekday {
  long: string;
  narrow: string;
}

/** One month's table: its name and its weeks of days. */
interface MonthTable {
  label: string;
  weeks: DayCell[][];
}

/**
 * 2024-01-07 is a Sunday, a stable anchor for deriving localised names.
 * Gregorian, as every name here is: the grid is Gregorian whatever the locale.
 */
function weekdayHeaders(locale: string, weekStartsOn: number): Weekday[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, 7 + ((weekStartsOn + index) % 7));
    return {
      long: date.toLocaleDateString(locale, { weekday: "long", calendar: "gregory" }),
      narrow: date.toLocaleDateString(locale, { weekday: "narrow", calendar: "gregory" }),
    };
  });
}

function longDate(day: YMD, locale: string): string {
  return ymdToDate(day).toLocaleDateString(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    calendar: "gregory",
  });
}

/**
 * A date field with its own calendar grid — the other date component, and the
 * only one of the four that is a `<table>`.
 *
 * ```html
 * <div uioDatePicker label="Date" [(value)]="dates" selectionMode="range"></div>
 * ```
 *
 * ── Why this is written out rather than composed ────────────────────────────
 *
 * The other three libraries delegate the whole of this to Ark's DatePicker
 * machine, so its DOM is zag's rather than the design system's: `data-selectable`
 * beside `data-unavailable` beside `data-outside-range`, three different reasons
 * a cell cannot be chosen, each with its own rule in `DatePicker.css`. Angular
 * has no machine, so every one of those is decided in {@link cells} — which is
 * also where the difference from the hand-written `Calendar` lives: this grid
 * carries zag's vocabulary and zag's presence-only encoding (`data-selected=""`),
 * where `Calendar` carries our own and writes `"true"`.
 *
 * ── The one thing it deliberately does not do ───────────────────────────────
 *
 * The view trigger — the month label in the header — is inert. All four
 * libraries render only the *day* view, so there is no year view to switch to;
 * in React, clicking it hides the day view and leaves an empty popup, which is
 * behaviour worth not reproducing. The button stays because its id is part of
 * the rendered contract, and because the day the year view is built it is
 * already in the right place.
 *
 * @deprecated Use DateInput for a single date or DateRangeInput for a range. DatePicker is no longer documented and will be removed in the next major release.
 */
@Component({
  selector: "div[uioDatePicker]",
  standalone: true,
  exportAs: "uioDatePicker",
  imports: [NgTemplateOutlet, UioFieldError, UioIcon],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioDatePicker), multi: true },
  ],
  template: `
    @if (label(); as text) {
      <label
        class="field__label"
        data-scope="date-picker"
        data-part="label"
        data-index="0"
        [id]="partId('label:0')"
        [attr.for]="multiple() ? partId('trigger') : inputId(0)"
        [attr.data-state]="state()"
        [attr.data-disabled]="flag(isDisabled())"
        [attr.data-readonly]="flag(readOnly())"
        [attr.data-invalid]="flag(isInvalid())"
        >{{ text }}@if (required()) {<span class="field__required" aria-hidden="true"></span>}</label
      >
    }

    <!--
      In multiple mode the dates are tags and nothing is typed: the trigger is
      the field, stretched under the tags (see DatePicker.css), and the label
      points at it. The other modes keep the inputs and the calendar button.
    -->
    <div
      [class]="multiple() ? 'date-picker__control date-picker__box' : 'date-picker__control'"
      data-scope="date-picker"
      data-part="control"
      [id]="partId('control')"
      [attr.data-disabled]="flag(isDisabled())"
      [attr.data-placeholder-shown]="flag(isEmpty())"
      [attr.data-invalid]="flag(isInvalid())"
    >
      @if (multiple()) {
        <ng-container [ngTemplateOutlet]="trigger" />
        <div #tagRow class="date-picker__tags" aria-hidden="true">
          @for (date of shownDates(); track $index; let i = $index) {
            <span [class]="TAG" data-tag="" [attr.data-overflowed]="i >= shownTags() ? '' : null"
              ><span class="tag__label">{{ date }}</span>
              @if (interactive()) {
                <button
                  type="button"
                  class="tag__remove"
                  tabindex="-1"
                  [attr.aria-label]="'Remove ' + date"
                  (pointerdown)="$event.preventDefault()"
                  (click)="removeAt(i)"
                >
                  <span uioIcon [name]="glyph('close')" [size]="12"></span>
                </button>
              }
            </span>
          }
          @if (moreTags() > 0) {
            <span [class]="TAG_MORE"
              ><span class="tag__label">+{{ moreTags() }}</span></span
            >
          }
        </div>
        <span class="date-picker__indicator" aria-hidden="true">
          <span uioIcon [name]="glyph('calendar')" [size]="iconSize()"></span>
        </span>
        <!--
          What the form sends, the dates joined as a TagsInput joins its tags,
          and what carries required: visually hidden rather than hidden, so the
          browser can say why an empty one blocks a submit, and passing focus on
          to the field.
        -->
        <input
          tabindex="-1"
          aria-hidden="true"
          [attr.style]="HIDDEN"
          (focus)="passFocusOn($event)"
          [attr.name]="formValue() === 'data' ? null : name()"
          [attr.required]="required() ? '' : null"
          [disabled]="isDisabled()"
          [value]="shownText()"
        />
      } @else {
        @for (index of inputIndexes(); track index) {
          <input
            class="date-picker__input"
            data-scope="date-picker"
            data-part="input"
            autocomplete="off"
            autocorrect="off"
            spellcheck="false"
            [attr.placeholder]="placeholder()"
            [id]="inputId(index)"
            [attr.name]="formValue() === 'data' ? null : name()"
            [attr.data-index]="index"
            [attr.data-state]="state()"
            [attr.data-placeholder-shown]="flag(isEmpty())"
            [attr.readonly]="readOnly() ? '' : null"
            [attr.required]="required() ? '' : null"
            [attr.aria-invalid]="isInvalid() ? 'true' : null"
            [attr.data-invalid]="flag(isInvalid())"
            [disabled]="isDisabled()"
            [value]="displayValue(index)"
            (input)="onInput($event)"
            (change)="onInputChange($event, index)"
            (blur)="onTouched()"
          />
        }
        <ng-container [ngTemplateOutlet]="trigger" />
      }
    </div>
    <ng-template #trigger>
      <button
        [class]="multiple() ? 'date-picker__field' : 'date-picker__trigger'"
        data-scope="date-picker"
        data-part="trigger"
        type="button"
        aria-haspopup="grid"
        [id]="partId('trigger')"
        [attr.aria-label]="open() ? 'Close calendar' : 'Open calendar'"
        [attr.aria-labelledby]="multiple() ? fieldNamedBy() : null"
        [attr.aria-controls]="partId('content')"
        [attr.aria-expanded]="open() ? 'true' : 'false'"
        [attr.data-state]="state()"
        [attr.data-placeholder-shown]="flag(isEmpty())"
        [attr.data-placement]="anchored.placement()"
        [attr.data-side]="anchored.side()"
        [disabled]="isDisabled()"
        (click)="toggle()"
        (blur)="multiple() && onTouched()"
      >
        @if (multiple()) {
          <span class="date-picker__value" [id]="partId('value')">{{ shownText() }}</span>
        } @else {
          <span uioIcon [name]="glyph('calendar')" [size]="iconSize()"></span>
        }
      </button>
    </ng-template>
    <!-- The inputs keep required; the ISO dates go in entries of their own. -->
    @if (formValue() === "data" && name()) {
      @for (date of dataValues(); track $index) {
        <input type="hidden" [attr.name]="name()" [value]="date" [disabled]="disabledInput()" />
      }
    }

    @if (helperVisible()) {
      <span class="field__description">{{ helperText() }}</span>
    }
    <span uioFieldError [message]="errorMessage()"></span>

    <!-- See UioPopover: a view container anchored on the host is re-homed by projection. -->
    <ng-container #anchor />
    <ng-template #surface>
      <!--
        The positioner class must stay a plain string literal — the
        overlay-stacking test scans for it.
      -->
      <div
        class="date-picker__positioner"
        data-scope="date-picker"
        data-part="positioner"
        [id]="partId('positioner')"
      >
        <div
          class="date-picker__popup"
          data-scope="date-picker"
          data-part="content"
          role="application"
          aria-roledescription="datepicker"
          aria-label="calendar"
          tabindex="-1"
          [id]="partId('content')"
          [attr.data-state]="state()"
          [attr.hidden]="open() ? null : ''"
          [attr.data-placement]="anchored.placement()"
          [attr.data-side]="anchored.side()"
        >
          <div data-scope="date-picker" data-part="view">
            <div
              class="date-picker__view-control"
              data-scope="date-picker"
              data-part="view-control"
              data-view="day"
            >
              <button
                class="date-picker__nav"
                data-scope="date-picker"
                data-part="prev-trigger"
                type="button"
                aria-label="Switch to previous month"
                [id]="partId('prev:day')"
                [disabled]="prevDisabled()"
                [attr.data-disabled]="flag(prevDisabled())"
                (click)="page(-1)"
              >
                <span uioIcon [name]="glyph('chevron-left')" [size]="NAV_ICON_SIZE"></span>
              </button>
              <button
                class="date-picker__view-trigger"
                data-scope="date-picker"
                data-part="view-trigger"
                data-view="day"
                type="button"
                aria-description="Switch to month view"
                [id]="partId('view:day')"
              >
                <div data-scope="date-picker" data-part="range-text">{{ rangeText() }}</div>
              </button>
              <button
                class="date-picker__nav"
                data-scope="date-picker"
                data-part="next-trigger"
                type="button"
                aria-label="Switch to next month"
                [id]="partId('next:day')"
                [disabled]="nextDisabled()"
                [attr.data-disabled]="flag(nextDisabled())"
                (click)="page(1)"
              >
                <span uioIcon [name]="glyph('chevron-right')" [size]="NAV_ICON_SIZE"></span>
              </button>
            </div>

            <!--
              One table per month on show (numOfMonths), each named after its
              own month, where zag names every table after the whole range.
            -->
            <div class="date-picker__months">
              @for (month of months(); track $index) {
                <table
                  class="date-picker__table"
                  data-scope="date-picker"
                  data-part="table"
                  role="grid"
                  data-columns="7"
                  data-view="day"
                  tabindex="-1"
                  [id]="partId('table:day ' + $index)"
                  [attr.aria-label]="month.label"
                  [attr.aria-multiselectable]="multiSelectable()"
                  (keydown)="onGridKeydown($event)"
                >
                  <thead
                    data-scope="date-picker"
                    data-part="table-head"
                    aria-hidden="true"
                    data-view="day"
                  >
                    <tr data-scope="date-picker" data-part="table-row" data-view="day">
                      @for (weekday of weekdays(); track weekday.long) {
                        <th
                          class="date-picker__weekday"
                          data-scope="date-picker"
                          data-part="table-header"
                          data-view="day"
                          [attr.aria-label]="weekday.long"
                        >
                          {{ weekday.narrow }}
                        </th>
                      }
                    </tr>
                  </thead>
                  <tbody data-scope="date-picker" data-part="table-body" data-view="day">
                    @for (week of month.weeks; track week[0]!.value) {
                      <tr data-scope="date-picker" data-part="table-row" data-view="day">
                        @for (cell of week; track cell.value) {
                          <td
                            class="date-picker__cell"
                            data-scope="date-picker"
                            data-part="table-cell"
                            role="gridcell"
                            [attr.aria-disabled]="cell.ariaDisabled"
                            [attr.aria-selected]="cell.ariaSelected"
                            [attr.aria-invalid]="cell.ariaInvalid"
                            [attr.data-value]="cell.value"
                          >
                            <div
                              class="date-picker__day"
                              data-scope="date-picker"
                              data-part="table-cell-trigger"
                              role="button"
                              data-view="day"
                              [id]="partId('cell-trigger:' + cell.value)"
                              [attr.tabindex]="cell.tabIndex"
                              [attr.aria-label]="cell.ariaLabel"
                              [attr.aria-disabled]="cell.ariaDisabled"
                              [attr.aria-invalid]="cell.ariaInvalid"
                              [attr.data-disabled]="cell.disabled"
                              [attr.data-selectable]="cell.selectable"
                              [attr.data-selected]="cell.selected"
                              [attr.data-value]="cell.value"
                              [attr.data-unavailable]="cell.unavailable"
                              [attr.data-outside-range]="cell.outsideRange"
                              [attr.data-weekend]="cell.weekend"
                              [attr.data-today]="cell.today"
                              [attr.data-focus]="cell.focus"
                              [attr.data-range-start]="cell.rangeStart"
                              [attr.data-range-end]="cell.rangeEnd"
                              [attr.data-in-range]="cell.inRange"
                              (click)="choose(cell)"
                            >
                              {{ cell.day }}
                            </div>
                          </td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </div>
          </div>
        </div>
      </div>
    </ng-template>
  `,
  host: {
    // Rendered in the browser, not hydrated: see "Server rendering" in overlay/surface.ts.
    ngSkipHydration: "true",
    "[class]": "hostClass()",
    "[id]": "rootId",
    "[attr.data-empty]": "flag(isEmpty())",
  },
})
export class UioDatePicker extends UioPart implements OnInit, OnDestroy, ControlValueAccessor {
  protected readonly glyph = glyph;
  readonly scope = "date-picker";
  readonly part = "root";

  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows an error message; `true` marks the field invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  /** ISO dates. An array even in single mode, because `range` selects two. */
  readonly value = model<string[]>([]);
  /**
   * How many dates may be picked. Defaults to 'single'. In 'multiple' the field
   * shows the dates as tags, with a "+N" for those that do not fit, and opens
   * the calendar rather than taking typing.
   */
  readonly selectionMode = input<DatePickerSelectionMode>("single");
  readonly min = input<string | undefined>(undefined);
  readonly max = input<string | undefined>(undefined);
  /** Months shown side by side. Defaults to 1. */
  readonly numOfMonths = input(1);
  /**
   * BCP-47 locale driving month names, weekday order, formatting and how a
   * typed date is read. Without one, the app's `LOCALE_ID`, which is en-US
   * unless the app provides one.
   */
  readonly locale = input<string | undefined>(undefined);
  readonly open = model(false);
  readonly size = input<DatePickerSize>("md");
  readonly variant = input<DatePickerVariant>("default");
  readonly required = input(false, { transform: booleanAttribute });
  readonly readOnlyInput = input(false, { alias: "readOnly", transform: booleanAttribute });
  readonly disabledInput = input(false, {
    alias: "disabled",
    transform: booleanAttribute,
  });
  readonly name = input<string | undefined>(undefined);
  /**
   * What the form receives on submit. "text", the default, sends what the field
   * shows, such as "03/14/2026", and in multiple mode every date in one entry,
   * "03/14/2026, 03/20/2026"; "data" sends ISO dates, "2026-03-14": one entry
   * for a single date (empty for none), start then end for a range, one per
   * date in multiple mode.
   */
  readonly formValue = input<FormValue>("text");
  /** `formValue="data"`: the ISO dates as a form sends them. */
  protected readonly dataValues = computed(() =>
    dateFormValues(this.value(), this.selectionMode()),
  );

  private readonly formDisabled = signal(false);
  /** The `disabled` input, or a form that disabled the control. */
  protected readonly isDisabled = computed(() => this.disabledInput() || this.formDisabled());
  override readonly disabled: Signal<boolean> = this.isDisabled;
  override readonly readOnly: Signal<boolean> = this.readOnlyInput;
  /**
   * The open state, and deliberately *not* `data-invalid`.
   *
   * zag reflects `invalid` onto the label, the control and the inputs, but not
   * the root, so the base's `invalid` is left at its default here, the parts
   * bind it themselves, and the attributes that do belong on the root are
   * bound above.
   */
  override readonly state = computed(() => (this.open() ? "open" : "closed"));

  protected readonly machine = nextMachineId();
  readonly anchored = new AnchoredSurface(inject(Overlay));

  protected readonly NAV_ICON_SIZE = NAV_ICON_SIZE;
  protected readonly flag = stateFlag;

  private readonly today = todayYMD();

  /** What Ark's LocaleProvider is to the other three libraries. */
  private readonly appLocale = inject(LOCALE_ID);
  protected readonly resolvedLocale = computed(() => this.locale() ?? this.appLocale);
  /** The week's first day, 0 for Sunday, where zag's grid starts it. */
  private readonly weekStart = computed(() => firstDayOfWeek(this.resolvedLocale()));
  protected readonly placeholder = computed(() => typedDatePlaceholder(this.resolvedLocale()));

  /** Derived from `error`, and bound only where Ark puts it: on the input. */
  protected readonly isInvalid = computed(() => !!this.error());
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.isInvalid());
  protected readonly hostClass = computed(() =>
    datePickerStyles({ size: this.size(), variant: this.variant() }),
  );
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size() as ControlSize]);

  protected readonly selectedDays = computed(() =>
    this.value()
      .map((iso) => parseISODate(iso))
      .filter((day): day is YMD => !!day),
  );
  protected readonly isEmpty = computed(() => this.selectedDays().length === 0);
  private readonly minDay = computed(() => parseISODate(this.min()));
  private readonly maxDay = computed(() => parseISODate(this.max()));

  /** How many months are on show; zag reads anything falsy as one. */
  private readonly monthCount = computed(() => Math.max(1, Math.floor(this.numOfMonths() || 1)));

  /**
   * The months on show and the day the grid's roving focus is on, which zag
   * keeps apart: with more than one month, focus moves across months without
   * the page moving. Seeded in `ngOnInit`, where the inputs are first bound,
   * and changed only through `setFocused`, `setPage` and `turnPage`, which
   * apply zag's rules for when the page follows.
   */
  private readonly visible = signal<VisiblePage>({
    start: startOfMonth(this.today),
    focused: this.today,
  });
  private readonly focused = computed(() => this.visible().focused);
  private readonly start = computed(() => this.visible().start);
  private readonly end = computed(() => visibleEnd(this.start(), this.monthCount()));

  /** The first of each month on show. */
  private readonly visibleMonths = computed(() =>
    Array.from({ length: this.monthCount() }, (_, index) => {
      const date = new Date(this.start().year, this.start().month + index, 1);
      return { year: date.getFullYear(), month: date.getMonth(), day: 1 };
    }),
  );

  /** Ark's `RangeText`: the first month on show and the last, when they differ. */
  protected readonly rangeText = computed(() => {
    const locale = this.resolvedLocale();
    const first = monthLabel(this.start().year, this.start().month, locale);
    const last = monthLabel(this.end().year, this.end().month, locale);
    return first === last ? first : `${first} - ${last}`;
  });
  protected readonly weekdays = computed(() =>
    weekdayHeaders(this.resolvedLocale(), this.weekStart()),
  );
  protected readonly inputIndexes = computed(() =>
    this.selectionMode() === "range" ? [0, 1] : [0],
  );
  /** Ark marks the grid multi-selectable for any mode that takes more than one day. */
  protected readonly multiSelectable = computed(() =>
    this.selectionMode() === "single" ? null : "true",
  );

  /**
   * Paging stops at the range holding the bound, not at the bound itself.
   *
   * Zag asks whether the day just past the visible range is still valid: the
   * page before this one is out of bounds exactly when the first month on show
   * already contains `min`, and the page after when the last contains `max`.
   */
  protected readonly prevDisabled = computed(
    () => !isWithin(addDays(this.start(), -1), this.minDay(), this.maxDay()),
  );
  protected readonly nextDisabled = computed(
    () => !isWithin(addDays(this.end(), 1), this.minDay(), this.maxDay()),
  );

  /** One table per month on show, each with its own month's days. */
  protected readonly months = computed((): MonthTable[] => {
    const locale = this.resolvedLocale();
    return this.visibleMonths().map((month) => ({
      label: monthLabel(month.year, month.month, locale),
      weeks: this.monthCells(month),
    }));
  });

  private monthCells(view: YMD): DayCell[][] {
    const mode = this.selectionMode();
    const selected = this.selectedDays();
    const min = this.minDay();
    const max = this.maxDay();
    const focused = this.focused();
    const locale = this.resolvedLocale();
    const disabled = this.isDisabled();
    const [start, end] = mode === "range" ? selected : [];

    return datePickerWeeks(view, this.weekStart()).map((week) =>
      week.map((day): DayCell => {
        // A day of the month before or after, shown to fill a week: never
        // pickable, and never the focused cell, which is the one in its own
        // month's table when another table shows it too.
        const outsideRange = !isSameMonth(day, view);
        const unavailable = !isWithin(day, min, max);
        const selectable = !outsideRange && !unavailable;
        const isSelected = selected.some((value) => isSameYMD(value, day));
        const rangeStart = mode === "range" && !!start && !!end && isSameYMD(day, start);
        const rangeEnd = mode === "range" && !!start && !!end && isSameYMD(day, end);
        const inRange =
          mode === "range" &&
          !!start &&
          !!end &&
          compareYMD(day, start) >= 0 &&
          compareYMD(day, end) <= 0;
        const isFocused = isSameYMD(day, focused) && !outsideRange;

        const text = longDate(day, locale);
        const ariaLabel = unavailable
          ? `Not available. ${text}`
          : rangeStart
            ? `Starting range from ${text}`
            : rangeEnd
              ? `Range ending at ${text}`
              : inRange
                ? `In range. ${text}`
                : isSelected && mode !== "range"
                  ? `Selected date. ${text}`
                  : `Choose ${text}`;

        return {
          ymd: day,
          value: toISODate(day),
          day: day.day,
          pickable: selectable,
          ariaLabel,
          ariaDisabled: selectable ? null : "true",
          ariaSelected: isSelected || inRange ? "true" : "false",
          ariaInvalid: unavailable ? "true" : null,
          disabled: stateFlag(!selectable),
          selectable: stateFlag(selectable),
          selected: stateFlag(isSelected),
          unavailable: stateFlag(unavailable),
          outsideRange: stateFlag(outsideRange),
          weekend: stateFlag(isWeekendDay(day, locale)),
          today: stateFlag(isSameYMD(day, this.today)),
          focus: stateFlag(isFocused),
          rangeStart: stateFlag(rangeStart),
          rangeEnd: stateFlag(rangeEnd),
          inRange: stateFlag(inRange),
          tabIndex: isFocused && !disabled ? 0 : -1,
        };
      }),
    );
  }

  // ── Multiple mode's field ──────────────────────────────────────────────────

  protected readonly multiple = computed(() => this.selectionMode() === "multiple");
  /** Whether a tag can be removed: never while disabled or read-only. */
  protected readonly interactive = computed(() => !this.isDisabled() && !this.readOnly());
  /** Each date as the field shows it, as zag's `valueAsString` has it. */
  protected readonly shownDates = computed(() =>
    this.selectedDays().map((day) => this.formatDate(day)),
  );
  protected readonly shownText = computed(() => this.shownDates().join(", "));
  /**
   * The field is named by the label and then its dates. With no label, the
   * trigger's own name ("Open calendar") leads instead.
   */
  protected readonly fieldNamedBy = computed(
    () => `${this.label() ? this.partId("label:0") : this.partId("trigger")} ${this.partId("value")}`,
  );

  /** How many tags fit on the line; null until there is layout to measure. */
  private readonly fits = signal<number | null>(null);
  protected readonly shownTags = computed(() => this.fits() ?? this.shownDates().length);
  protected readonly moreTags = computed(() => this.shownDates().length - this.shownTags());
  protected readonly TAG = tagStyles({ variant: "neutral", size: "sm", appearance: "subtle" });
  protected readonly TAG_MORE = clsx(this.TAG, "date-picker__tag-more");
  protected readonly HIDDEN = VISUALLY_HIDDEN_INPUT;
  @ViewChild("tagRow") private tagRow?: ElementRef<HTMLElement>;
  private tagObserver?: ResizeObserver;

  @ViewChild("surface", { static: true }) private surface!: TemplateRef<unknown>;
  @ViewChild("anchor", { read: ViewContainerRef, static: true }) private anchor!: ViewContainerRef;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly direction = injectDirection();

  private surfaceView?: EmbeddedViewRef<unknown>;
  private applied = false;

  private readonly layer: DismissibleLayer = {
    surface: () => this.contentElement(),
    trigger: () => this.triggerElement(),
    dismiss: () => this.close(),
  };

  constructor() {
    super();
    effect(() => {
      this.open();
      untracked(() => this.sync());
    });
    // Re-measure the tag row after the dates change and whenever it resizes.
    afterRenderEffect(() => {
      this.shownDates();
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

  /** Ark spells the DatePicker's id prefix without the hyphen its scope has. */
  get rootId(): string {
    return `datepicker:${this.machine}`;
  }
  partId(part: string): string {
    return `datepicker:${this.machine}:${part}`;
  }
  protected inputId(index: number): string {
    return this.partId(`input:${index}`);
  }

  /**
   * `ngOnInit`, not `ngAfterViewInit`, and the queries are static because of it —
   * see `UioSelect` for why an inner surface has to be created first.
   */
  ngOnInit(): void {
    // zag's first focus: the earliest picked day, or today, held inside `min`
    // and `max`, on a page that starts with its month.
    const first = [...this.selectedDays()].sort(compareYMD)[0] ?? this.today;
    const focused = clampYMD(first, this.minDay(), this.maxDay());
    this.visible.set({ start: startOfMonth(focused), focused });

    const ref = this.anchored.create(
      this.host.nativeElement,
      anchoredPositions("bottom", "start", POPUP_GUTTER),
    );
    this.surfaceView = ref.attach(
      new TemplatePortal(this.surface, this.anchor),
    ) as EmbeddedViewRef<unknown>;
    applySurfaceStacking(ref);
    setSurfaceInteractive(ref, false);
    this.park();
  }

  ngOnDestroy(): void {
    removeLayer(this.layer);
    this.anchored.dispose();
    this.tagObserver?.disconnect();
  }

  show(): void {
    this.setOpen(true);
  }
  close(): void {
    this.setOpen(false);
  }
  toggle(): void {
    this.setOpen(!this.open());
  }

  /**
   * The formatted text one input shows: Ark's, two-digit day and month in the
   * locale's order and digits, Gregorian (`formatTypedDate`).
   */
  protected displayValue(index: number): string {
    const day = this.selectedDays()[index];
    return day ? this.formatDate(day) : "";
  }

  private formatDate(day: YMD): string {
    return formatTypedDate(day, this.resolvedLocale());
  }

  /** A tag's remove button: the date goes, and focus is on the first left, as zag's `setValue` does. */
  protected removeAt(index: number): void {
    if (!this.interactive()) return;
    const next = this.selectedDays().filter((_, at) => at !== index);
    this.commit(next.map(toISODate));
    if (next[0]) this.setFocused(next[0]);
  }

  /** The form input passes focus on to the field, where the dates are picked. */
  protected passFocusOn(event: FocusEvent): void {
    passFocus(event.currentTarget as Element, this.scope, '[data-part="trigger"]');
  }

  /** zag's `focusParsedDate`: as a date is typed, the grid's focus follows it. */
  protected onInput(event: Event): void {
    const day = readTypedDate((event.target as HTMLInputElement).value, this.resolvedLocale());
    if (day) this.setFocused(day);
  }

  /**
   * zag's `selectParsedDate`, as the field is left. Text it cannot read stands
   * for the focused day, which is the date the field had, or the last one
   * typed that it could read. Either is held inside `min` and `max`, and a
   * range typed back to front is put in order. Emptied, the field drops its
   * date.
   */
  protected onInputChange(event: Event, index: number): void {
    const field = event.target as HTMLInputElement;
    const typed = field.value.trim();
    const next = [...this.value()];
    if (!typed) {
      next.splice(index, 1);
      this.commit(next.filter(Boolean));
      return;
    }
    const day = readTypedDate(typed, this.resolvedLocale()) ?? this.focused();
    next[index] = toISODate(clampYMD(day, this.minDay(), this.maxDay()));
    const [start, end] = next;
    if (this.selectionMode() === "range" && start && end && end < start) next.reverse();
    this.commit(next.filter(Boolean));
    // The date may be the one it already had, and then no binding changes:
    // zag writes the field's text back either way.
    field.value = this.displayValue(index);
  }

  /** The previous and next buttons: zag pages by the whole visible range. */
  protected page(delta: 1 | -1): void {
    this.setPage(turnPage(this.visible(), delta, this.monthCount(), this.minDay(), this.maxDay()));
    flushNow(this.appRef);
  }

  /** zag's `setFocusedValue`: focus a day, moving the page only if it falls off. */
  private setFocused(day: YMD): void {
    if (isSameYMD(day, this.focused())) return;
    this.setPage(adjustPage(day, this.start(), this.monthCount(), this.minDay(), this.maxDay()));
  }

  /** And whatever moved focus, a focused day left off the page brings the page to it. */
  private setPage(next: VisiblePage): void {
    this.visible.set(followFocus(next, this.monthCount()));
  }

  protected choose(cell: DayCell): void {
    if (!cell.pickable || this.readOnly()) return;
    this.setFocused(cell.ymd);

    const mode = this.selectionMode();
    if (mode === "multiple") {
      const current = this.value();
      const next = current.includes(cell.value)
        ? current.filter((iso) => iso !== cell.value)
        : [...current, cell.value].sort();
      this.commit(next);
      return;
    }

    if (mode === "range") {
      const current = this.value();
      // A complete range starts a new one; a half-open one closes.
      if (current.length !== 1) {
        this.commit([cell.value]);
        return;
      }
      this.commit([current[0]!, cell.value].sort());
      this.close();
      return;
    }

    this.commit([cell.value]);
    this.close();
  }

  /**
   * zag's day-view keys. The arrows move a day or a week, across from one
   * month's table into the next; Home and End go to the first and last day on
   * show; PageUp and PageDown move a month, with Shift a year. Focus moving off
   * the page brings the page with it, by zag's rules (see `adjustPage`).
   */
  protected onGridKeydown(event: KeyboardEvent): void {
    const focused = this.focused();
    let next: YMD | null = null;
    // PageUp and PageDown move focus through `setAdjustedValue`, not
    // `setFocusedValue`: the page is decided even when the day is the same.
    let section: number | null = null;
    switch (logicalKey(event.key, this.direction())) {
      case "ArrowLeft":
        next = addDays(focused, -1);
        break;
      case "ArrowRight":
        next = addDays(focused, 1);
        break;
      case "ArrowUp":
        next = addDays(focused, -7);
        break;
      case "ArrowDown":
        next = addDays(focused, 7);
        break;
      case "Home":
        next = this.start();
        break;
      case "End":
        next = this.end();
        break;
      case "PageUp":
        section = event.shiftKey ? -12 : -1;
        break;
      case "PageDown":
        section = event.shiftKey ? 12 : 1;
        break;
      case "Enter":
      case " ": {
        event.preventDefault();
        const cell = this.months()
          .flatMap((month) => month.weeks.flat())
          .find((candidate) => candidate.focus !== null);
        if (cell) this.choose(cell);
        return;
      }
      default:
        return;
    }
    event.preventDefault();
    if (section !== null) {
      const count = this.monthCount();
      const day = shiftMonths(focused, section);
      this.setPage(adjustPage(day, this.start(), count, this.minDay(), this.maxDay()));
    } else if (next) {
      this.setFocused(next);
    }
    flushNow(this.appRef);
    this.focusedCell()?.focus({ preventScroll: true });
  }

  private commit(next: string[]): void {
    this.value.set(next);
    this.onChange(next);
    flushNow(this.appRef);
  }

  /** A form reset brings back the starting dates; the model reports them, as a pick would. */
  protected readonly formResetTracker = formReset(
    () => this.value(),
    (start) => {
      if (!sameValue(this.value(), start)) this.commit(start);
    },
  );

  private triggerElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-part="trigger"]');
  }
  private contentElement(): HTMLElement | null {
    return (
      this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>('[data-part="content"]') ??
      null
    );
  }
  private positionerElement(): HTMLElement | null {
    return (
      this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>(
        '[data-part="positioner"]',
      ) ?? null
    );
  }
  private focusedCell(): HTMLElement | null {
    return (
      this.anchored.overlayRef?.overlayElement.querySelector<HTMLElement>(
        '[data-part="table-cell-trigger"][data-focus]:not([data-outside-range])',
      ) ?? null
    );
  }

  private setOpen(next: boolean): void {
    if (next && this.isDisabled()) return;
    // Closing the calendar is leaving the control, wherever focus goes next.
    if (!next && this.open()) this.onTouched();
    this.open.set(next);
    if (next) pushLayer(this.document, this.layer);
    else removeLayer(this.layer);
    flushNow(this.appRef);
  }

  /**
   * Whether `sync` has run before. zag focuses the day as the calendar opens,
   * on the transition (`focusFirstSelectedDate`, `focusActiveCell`), so a
   * picker open from the first render leaves focus on the page (#380).
   * `UioFloatingPanel`'s `settled` has the whole story.
   */
  private settled = false;

  private sync(): void {
    const open = this.open();
    // Before the early return, so a picker that starts closed opens on a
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
    // zag's `focusFirstSelectedDate`: every open starts on the first selected
    // day, which also pages the grid back to its month, rather than on whatever
    // day was focused last. After a range is picked that is its start, not the
    // end that was clicked last.
    const first = this.selectedDays()[0];
    if (first) this.setFocused(first);
    this.surfaceView?.detectChanges();
    this.unpark();
    // Measured only now: while it was parked the popup was off-screen and the
    // CDK had placed a box with no size.
    this.anchored.reposition();
    raiseSurface(ref);
    setSurfaceInteractive(ref, true);
    if (transition) this.focusedCell()?.focus({ preventScroll: true });
    pushLayer(this.document, this.layer);
  }

  private applyClose(): void {
    this.applied = false;
    removeLayer(this.layer);
    this.surfaceView?.detectChanges();
    const ref = this.anchored.overlayRef;
    if (ref) setSurfaceInteractive(ref, false);
    this.park();
    restoreFocus(this.triggerElement());
  }

  /**
   * `.date-picker__popup` declares `display`, which overrides the `hidden`
   * attribute — so a closed popup stays laid out and swallows clicks unless it
   * is moved out of the way. Zag parks its positioner a viewport up for exactly
   * this reason.
   */
  private park(): void {
    const positioner = this.positionerElement();
    if (!positioner) return;
    positioner.style.transform = PARKED;
    positioner.style.pointerEvents = "none";
  }

  private unpark(): void {
    const positioner = this.positionerElement();
    if (!positioner) return;
    positioner.style.transform = "";
    positioner.style.pointerEvents = "";
  }

  // ── Forms ─────────────────────────────────────────────────────────────────

  protected onTouched: () => void = () => {};
  private onChange: (value: string[]) => void = () => {};

  /** ISO dates, an array as `value` is; `null` (a form's `reset()`) is none. */
  writeValue(value: string[] | null): void {
    this.value.set(value ?? []);
  }
  registerOnChange(fn: (value: string[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
