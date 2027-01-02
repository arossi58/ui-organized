import { NgTemplateOutlet } from "@angular/common";
import {
  AfterViewInit,
  ApplicationRef,
  Component,
  ElementRef,
  ViewChild,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
  afterNextRender,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  inputFieldStyles,
  parseISODate,
  toISODate,
  type ControlSize,
  type DateRangeInputVariants,
} from "@ui-organized/core";
import { UioCalendarGrid, type CalendarRange } from "../calendar/calendar-grid.js";
import { UioCalendarPresets, type DatePreset } from "../calendar/calendar-presets.js";
import { UioDatePopover, UioDatePopoverTrigger } from "../date-field/date-popover.js";
import { coarsePointer } from "../date-field/coarse-pointer.js";
import { openDatePicker } from "../date-field/open-date-picker.js";
import { UioIcon } from "../icons/icon.js";
import { flushNow } from "../overlay/flush.js";
import { nextMachineId } from "../part-ids.js";
import { glyph } from "../icons/glyph.js";
import { trackFocusModality } from "@ui-organized/core/focus-modality";
import { formReset } from "../form-reset.js";

export type DateRangeInputSize = NonNullable<DateRangeInputVariants["size"]>;

/** The paired ends of a range, as ISO `YYYY-MM-DD` strings; `""` when empty. */
export interface DateRangeValue {
  start: string;
  end: string;
}

const EMPTY_RANGE: DateRangeValue = { start: "", end: "" };

/** The icon pill in front of each control, which both ends share. */
const ADORNMENT =
  "input-affix__adornment input-affix__adornment--start input-affix__action";

/**
 * A from–to date range built from two native `<input type="date">` controls on
 * the Input field surface, under one shared label, helper text and error.
 *
 * ```html
 * <div uioDateRangeInput label="Stay" [(value)]="stay" min="2024-01-01"></div>
 * ```
 *
 * On a fine pointer the leading calendar buttons open one shared two-month range
 * calendar; on touch they defer to the OS-native picker. The two ends
 * auto-constrain each other — the end cannot precede the start — on top of the
 * optional `min`/`max`.
 *
 * ── Three things that look like details and are not ─────────────────────────
 *
 * **The root is not a `Field`.** It is a plain `role="group"` naming itself with
 * `aria-labelledby`, because two controls under one label is a group and not a
 * field: a `<label for>` may only name one of them. That is also why the label
 * is a `<span>`, the helper text a `<p>`, and the error pill is written out here
 * rather than being `UioFieldError` — outside a field that component renders no
 * id, and this group needs one to describe itself by.
 *
 * **Only the start button is a popover trigger.** One popover may have one
 * trigger and the range shares a single calendar, so the end button sets the
 * open state by hand. It is the one control in the date family whose behaviour
 * is written rather than delegated.
 *
 * **The row is split across two templates.** The coarse-pointer fork has to
 * bracket the popover as well as the button — a touch device renders no calendar
 * at all — and a template reference cannot cross an `@if`. The two inputs and
 * the separator, which is where all the attributes live, are shared between the
 * branches rather than written twice.
 */
@Component({
  selector: "div[uioDateRangeInput]",
  standalone: true,
  exportAs: "uioDateRangeInput",
  imports: [NgTemplateOutlet, UioCalendarGrid, UioCalendarPresets, UioDatePopover, UioDatePopoverTrigger, UioIcon],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioDateRangeInput), multi: true },
  ],
  host: {
    role: "group",
    "[class]": "hostClass()",
    "[attr.aria-labelledby]": "label() ? labelId : null",
    "[attr.aria-describedby]": "describedBy()",
    "[attr.data-disabled]": "isDisabled() ? 'true' : null",
  },
  template: `
    @if (label(); as text) {
      <span class="field__label" [id]="labelId"
        >{{ text }}@if (required()) {<span class="field__required" aria-hidden="true"></span>}</span
      >
    }

    @if (coarse()) {
      <div class="date-range__row" #row>
        <div class="input-affix date-range__field">
          <button
            type="button"
            [class]="ADORNMENT"
            [attr.aria-label]="startPickerLabel()"
            [disabled]="isDisabled()"
            (click)="onStartPicker()"
          >
            <span uioIcon [name]="glyph('calendar')" [size]="iconSize()"></span>
          </button>
          <ng-container [ngTemplateOutlet]="startInput" />
        </div>
        <ng-container [ngTemplateOutlet]="tail" />
      </div>
    } @else {
      <div class="date-range__row" #row>
        <div class="input-affix date-range__field">
          <button
            uioDatePopoverTrigger
            [datePopover]="surface"
            [class]="ADORNMENT"
            [attr.aria-label]="startPickerLabel()"
            [disabled]="isDisabled()"
          >
            <span uioIcon [name]="glyph('calendar')" [size]="iconSize()"></span>
          </button>
          <ng-container [ngTemplateOutlet]="startInput" />
        </div>
        <ng-container [ngTemplateOutlet]="tail" />
      </div>

      <uio-date-popover #surface="uioDatePopover" [label]="popupLabel()">
        @if (presets().length) {
          <div class="calendar-panel">
            <div
              uioCalendarPresets
              [presets]="presets()"
              [selected]="calendarRange()"
              [min]="min()"
              [max]="max()"
              [label]="presetsLabel()"
              (pick)="onPreset($event); surface.hide()"
            ></div>
            <div class="calendar-panel__body">
              <ng-container [ngTemplateOutlet]="rangeGrid" />
            </div>
          </div>
        } @else {
          <ng-container [ngTemplateOutlet]="rangeGrid" />
        }
        <ng-template #rangeGrid>
          <div
            uioCalendarGrid
            mode="range"
            [numMonths]="2"
            [rangeValue]="calendarRange()"
            [min]="calendarMin()"
            [max]="calendarMax()"
            [locale]="locale()"
            (rangeChange)="onRangeChange($event)"
            (rangeComplete)="surface.hide()"
          ></div>
        </ng-template>
      </uio-date-popover>
    }

    @if (helperVisible()) {
      <p class="field__description" [id]="helperId">{{ helperText() }}</p>
    }
    @if (errorVisible()) {
      <!--
        The pill UioFieldError renders, written out because this group is not an
        Ark Field: outside one that component emits no id, and no "data-scope"
        or "aria-live" either — which is what React renders here too.
      -->
      <span class="field-error text-emphasis-caption" [id]="errorId"
        ><span uioIcon class="field-error__icon" [name]="glyph('alert-circle')" [size]="ERROR_ICON_SIZE"></span
        >{{ errorMessage() }}</span
      >
    }

    <ng-template #startInput>
      <input
        #startControl
        type="date"
        class="field__control field__control--affix-start"
        [attr.data-empty]="current().start ? null : 'true'"
        [attr.min]="min()"
        [attr.max]="current().end || max()"
        [attr.name]="startName()"
        [attr.required]="required() ? '' : null"
        [attr.aria-label]="startLabel()"
        [attr.aria-invalid]="invalid() ? 'true' : null"
        [disabled]="isDisabled()"
        [value]="current().start"
        (input)="onEndpointInput($event, true)"
        (blur)="onTouched()"
      />
    </ng-template>

    <ng-template #tail>
      <span class="date-range__separator text-default-body-large" aria-hidden="true">{{
        separator()
      }}</span>
      <div class="input-affix date-range__field">
        <button
          type="button"
          [class]="ADORNMENT"
          [attr.aria-label]="endPickerLabel()"
          [disabled]="isDisabled()"
          (click)="onEndPicker()"
        >
          <span uioIcon [name]="glyph('calendar')" [size]="iconSize()"></span>
        </button>
        <input
          #endControl
          type="date"
          class="field__control field__control--affix-start"
          [attr.data-empty]="current().end ? null : 'true'"
          [attr.min]="current().start || min()"
          [attr.max]="max()"
          [attr.name]="endName()"
          [attr.required]="required() ? '' : null"
          [attr.aria-label]="endLabel()"
          [attr.aria-invalid]="invalid() ? 'true' : null"
          [disabled]="isDisabled()"
          [value]="current().end"
          (input)="onEndpointInput($event, false)"
          (blur)="onTouched()"
        />
      </div>
    </ng-template>
  `,
})
export class UioDateRangeInput implements AfterViewInit, ControlValueAccessor {
  /** Pointer vs keyboard, read by the field CSS for a quiet focus state on click. */
  protected readonly focusModalityTracker = afterNextRender(() => trackFocusModality());

  protected readonly glyph = glyph;
  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows an error message; `true` marks the range invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  readonly size = input<DateRangeInputSize>("md");
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabledInput = input(false, { alias: "disabled", transform: booleanAttribute });
  private readonly formDisabled = signal(false);
  /** The `disabled` input, or a form that disabled the control. */
  protected readonly isDisabled = computed(() => this.disabledInput() || this.formDisabled());

  /** Uncontrolled until something binds it — the fork `UioSwitch` describes. */
  readonly value = model<DateRangeValue>(EMPTY_RANGE);

  /** Earliest selectable date for both controls (ISO `YYYY-MM-DD`). */
  readonly min = input<string | undefined>(undefined);
  /** Latest selectable date for both controls (ISO `YYYY-MM-DD`). */
  readonly max = input<string | undefined>(undefined);
  /**
   * Shortcuts beside the calendar: "Last 7 days", "This month", a fixed range.
   * Picking one sets both ends and closes the popover.
   */
  readonly presets = input<readonly DatePreset[]>([]);
  /** The presets column's accessible name. Defaults to "Presets". */
  readonly presetsLabel = input<string | undefined>(undefined);
  /**
   * BCP 47 locale for the calendar popover's month names, weekday headings
   * and day names, such as `"de-DE"`. When unset, the calendar follows the
   * app's `LOCALE_ID` (`en-US` unless the app provides one), so a server and
   * a browser agree. The native fields' own text follows the browser.
   */
  readonly locale = input<string | undefined>(undefined);

  readonly startName = input<string | undefined>(undefined);
  readonly endName = input<string | undefined>(undefined);
  readonly startLabel = input("Start date");
  readonly endLabel = input("End date");
  /** Rendered between the two controls. Defaults to an en dash. */
  readonly separator = input("–");

  private readonly machine = nextMachineId();
  protected readonly labelId = `${this.machine}-label`;
  protected readonly helperId = `${this.machine}-helper`;
  protected readonly errorId = `${this.machine}-error`;

  protected readonly ADORNMENT = ADORNMENT;
  protected readonly ERROR_ICON_SIZE = 12;

  private readonly appRef = inject(ApplicationRef);
  protected readonly coarse = coarsePointer();

  protected readonly invalid = computed(() => !!this.error());
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.invalid());
  protected readonly errorVisible = computed(() => this.invalid() && !!this.errorMessage());
  protected readonly describedBy = computed(() => {
    const ids = [
      this.helperVisible() ? this.helperId : null,
      this.errorVisible() ? this.errorId : null,
    ].filter(Boolean);
    return ids.length ? ids.join(" ") : null;
  });

  protected readonly hostClass = computed(() =>
    clsx(inputFieldStyles({ size: this.size() }), "date-range"),
  );
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size() as ControlSize]);

  protected readonly current = computed(
    (): DateRangeValue => ({ start: this.value().start ?? "", end: this.value().end ?? "" }),
  );
  protected readonly calendarRange = computed(
    (): CalendarRange => ({
      start: parseISODate(this.current().start),
      end: parseISODate(this.current().end),
    }),
  );
  protected readonly calendarMin = computed(() => parseISODate(this.min()));
  protected readonly calendarMax = computed(() => parseISODate(this.max()));

  protected readonly startPickerLabel = computed(() => `${this.startLabel()} — choose date`);
  protected readonly endPickerLabel = computed(() => `${this.endLabel()} — choose date`);
  protected readonly popupLabel = computed(
    () => `${this.startLabel()} — ${this.endLabel()}, choose dates`,
  );

  @ViewChild("row") private row?: ElementRef<HTMLElement>;
  @ViewChild("startControl") private startControl?: ElementRef<HTMLInputElement>;
  @ViewChild("endControl") private endControl?: ElementRef<HTMLInputElement>;
  @ViewChild(UioCalendarGrid) private calendar?: UioCalendarGrid;
  @ViewChild(UioDatePopover) private popover?: UioDatePopover;

  ngAfterViewInit(): void {
    // The whole row, not the 32px button — the popup belongs to the pair. And
    // opened onto the calendar's active day rather than the "Previous month"
    // button, which is what `focusInside` would otherwise find first.
    this.popover?.anchorTo(this.row?.nativeElement ?? null, null);
    if (this.popover) {
      this.popover.initialFocus = () => this.calendar?.activeDayElement() ?? null;
    }
  }

  protected onStartPicker(): void {
    openDatePicker(this.startControl?.nativeElement ?? null);
  }

  /**
   * The end button, which is a plain button in both modes.
   *
   * On touch it opens the OS picker for its own control; on a fine pointer it
   * opens the shared calendar, because a popover may only have one trigger and
   * the start button already is it.
   */
  protected onEndPicker(): void {
    if (this.coarse()) {
      openDatePicker(this.endControl?.nativeElement ?? null);
      return;
    }
    this.popover?.show();
  }

  protected onEndpointInput(event: Event, isStart: boolean): void {
    const next = (event.target as HTMLInputElement).value;
    const current = this.current();
    this.update(isStart ? { start: next, end: current.end } : { start: current.start, end: next });
  }

  protected onRangeChange(range: CalendarRange): void {
    this.update({
      start: range.start ? toISODate(range.start) : "",
      end: range.end ? toISODate(range.end) : "",
    });
  }

  protected onPreset(range: { start: { year: number; month: number; day: number }; end: { year: number; month: number; day: number } }): void {
    this.update({ start: toISODate(range.start), end: toISODate(range.end) });
  }

  private update(next: DateRangeValue): void {
    this.value.set(next);
    this.onChange(next);
    // Both ends and the calendar's band are refreshed by different views; see
    // `write` in `UioDateFieldBase` for why a discrete interaction flushes.
    flushNow(this.appRef);
  }

  /** A form reset brings back the starting range; the model reports it, as an edit would. */
  protected readonly formResetTracker = formReset(
    () => this.value(),
    (start) => {
      const now = this.value();
      if (now.start === start.start && now.end === start.end) return;
      this.update(start);
    },
  );

  // ── Forms ─────────────────────────────────────────────────────────────────

  protected onTouched: () => void = () => {};
  private onChange: (value: DateRangeValue) => void = () => {};

  /** `{ start, end }` as ISO dates; `null` (a form's `reset()`) empties both. */
  writeValue(value: DateRangeValue | null): void {
    this.value.set(value ?? EMPTY_RANGE);
  }
  registerOnChange(fn: (value: DateRangeValue) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
