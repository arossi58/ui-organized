import {
  ApplicationRef,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  type Signal,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { angleSliderStyles, logicalKey, type AngleSliderVariants } from "@ui-organized/core";
import { injectDirection } from "../direction.js";
import { UioPart, stateFlag } from "../part.js";
import { UioFieldError } from "../field-error/field-error.js";
import { nextMachineId } from "../part-ids.js";
import { flushNow } from "../overlay/flush.js";
import { formReset } from "../form-reset.js";

export type AngleSliderSize = NonNullable<AngleSliderVariants["size"]>;

/** The dial's fixed bounds. 359, not 360 — 360° *is* 0°. */
export const ANGLE_MIN = 0;
export const ANGLE_MAX = 359;

export const clampAngle = (degree: number) => Math.min(Math.max(degree, ANGLE_MIN), ANGLE_MAX);

/**
 * Snap a dragged angle to the nearest step, with one asymmetry that is zag's
 * and worth keeping: a value that rounds *up* onto 359 wraps to 0 instead, so a
 * dial with `step={1}` passes through the top of the circle rather than sticking
 * one degree short of it.
 */
export function constrainAngle(degree: number, step: number): number {
  const clamped = clampAngle(degree);
  const upper = Math.ceil(clamped / step);
  const nearest = Math.round(clamped / step);
  if (upper < clamped / step) return nearest * step;
  return upper * step === ANGLE_MAX ? ANGLE_MIN : upper * step;
}

/**
 * The angle of `point` around the centre of `rect`, measured clockwise from
 * twelve o'clock. Zag's `getPointAngle`.
 *
 * `atan2(x, y)` rather than the usual `atan2(y, x)`: swapping the arguments
 * rotates the frame so that zero is *up* rather than to the right, which is
 * where a dial's zero is. The `360 - deg` then turns the result clockwise,
 * because screen coordinates run down the page while angles run up it.
 */
export function angleAtPoint(
  rect: { left: number; top: number; width: number; height: number },
  point: { x: number; y: number },
): number {
  const x = point.x - (rect.left + rect.width / 2);
  const y = point.y - (rect.top + rect.height / 2);
  const degrees = Math.atan2(x, y) * (180 / Math.PI) + 180;
  return 360 - degrees;
}

/** The same angle turned the other way round the dial: zag's `mirrorAngle`. */
function mirrorAngle(angle: number): number {
  return (360 - angle) % 360;
}

/** Zag's `snapValueToStep` against the dial's own bounds. */
export function snapAngleToStep(value: number, step: number): number {
  const remainder = (value - ANGLE_MIN) % step;
  const snapped =
    Math.abs(remainder) * 2 >= step
      ? value + Math.sign(remainder) * (step - Math.abs(remainder))
      : value - remainder;
  if (snapped < ANGLE_MIN) return ANGLE_MIN;
  if (snapped > ANGLE_MAX) {
    const steps = Math.floor((ANGLE_MAX - ANGLE_MIN) / step);
    return steps <= 0 ? ANGLE_MAX : ANGLE_MIN + steps * step;
  }
  return snapped;
}

/**
 * A circular dial for picking an angle.
 *
 * ```html
 * <div uioAngleSlider label="Rotation" [(value)]="angle" [markers]="[0, 90, 180, 270]"></div>
 * ```
 *
 * ── The readout is a plain div, deliberately ────────────────────────────────
 *
 * Zag's `valueText` part has an id and part attributes, and Ark's React
 * `ValueText` **does not spread them** — it renders a bare `ark.div` whose only
 * job is to hold the text. That is upstream behaviour rather than a choice, and
 * it is reproduced here rather than corrected, because the four libraries have
 * to render the same element. Rendering the part properly would give Angular an
 * id nobody else has and shift every id placeholder after it in the gate.
 *
 * ── The thumb names a label that may not exist ──────────────────────────────
 *
 * `aria-labelledby` always points at `…:label`, whether or not a caption was
 * given — again zag's, again reproduced. Because the label id is built from the
 * root id, the dangling reference normalises to the same placeholder in all four
 * libraries, which is why the *shape* of an id is part of the contract even when
 * the literal is not.
 */

/**
 * How zag focuses the thumb after a press: without a focus ring. TypeScript's
 * DOM types do not know `focusVisible` yet, hence the wider type.
 */
const QUIET_FOCUS: FocusOptions & { focusVisible?: boolean } = { focusVisible: false };

@Component({
  selector: "div[uioAngleSlider]",
  standalone: true,
  exportAs: "uioAngleSlider",
  imports: [UioFieldError],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioAngleSlider), multi: true },
  ],
  template: `
    <div
      class="angle-slider__control"
      data-scope="angle-slider"
      data-part="control"
      role="presentation"
      [id]="partId('control')"
      [attr.data-disabled]="flag(disabled())"
      [attr.data-invalid]="flag(invalid())"
      [attr.data-readonly]="flag(readOnly())"
      [style.touch-action]="'none'"
      [style.user-select]="'none'"
      (pointerdown)="onControlPointerDown($event)"
    >
      @if (markers().length) {
        <div class="angle-slider__markers" data-scope="angle-slider" data-part="marker-group">
          <!-- A <span>, as Ark renders it in the other three libraries. -->
          @for (marker of markers(); track $index) {
            <span
              class="angle-slider__marker"
              data-scope="angle-slider"
              data-part="marker"
              [attr.data-value]="marker"
              [attr.data-state]="markerState(marker)"
              [attr.data-disabled]="flag(disabled())"
              [style.--marker-value]="marker"
              [style.--marker-display-value]="displayAngle(marker)"
              [style.rotate]="'calc(var(--marker-display-value) * 1deg)'"
            ></span>
          }
        </div>
      }
      <!--
        The readout sits in the hollow of the ring. It stays inside the control
        so it is centred on the dial rather than on the field column, and CSS
        makes it click-through so the dial still tracks a press on it. Same
        placement as the other three libraries — ".angle-slider__readout" is the
        shared rule that positions it, and the header this used to render had no
        rule at all.
      -->
      @if (showValue() || label()) {
        <div class="angle-slider__readout">
          @if (showValue()) {
            <span class="angle-slider__value">{{ current() }}°</span>
          }
          @if (label(); as text) {
            <label
              class="angle-slider__label"
              data-scope="angle-slider"
              data-part="label"
              [id]="partId('label')"
              [attr.for]="partId('input')"
              [attr.data-disabled]="flag(disabled())"
              [attr.data-invalid]="flag(invalid())"
              [attr.data-readonly]="flag(readOnly())"
              (click)="focusThumb($event)"
              >{{ text }}</label
            >
          }
        </div>
      }
      <div
        class="angle-slider__thumb"
        data-scope="angle-slider"
        data-part="thumb"
        role="slider"
        aria-valuemax="360"
        aria-valuemin="0"
        [id]="partId('thumb')"
        [attr.aria-labelledby]="partId('label')"
        [attr.aria-valuenow]="current()"
        [attr.tabindex]="thumbTabIndex()"
        [attr.data-disabled]="flag(disabled())"
        [attr.data-invalid]="flag(invalid())"
        [attr.data-readonly]="flag(readOnly())"
        [style.rotate]="'var(--angle)'"
        (keydown)="onKeydown($event)"
        (blur)="onTouched()"
      ></div>
    </div>

    @if (helperVisible()) {
      <span class="field__description">{{ helperText() }}</span>
    }
    <span uioFieldError [message]="errorMessage()"></span>
    <input
      type="hidden"
      [id]="partId('input')"
      [attr.name]="name()"
      [value]="current()"
      [disabled]="disabled()"
    />
  `,
  host: {
    "[class]": "hostClass()",
    "[id]": "rootId",
    "[style.--value]": "current()",
    "[style.--angle]": "displayAngle(current()) + 'deg'",
  },
})
export class UioAngleSlider extends UioPart implements ControlValueAccessor {
  readonly scope = "angle-slider";
  readonly part = "root";

  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows a message; `true` marks the dial invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  /** Uncontrolled until something binds it — see `UioSwitch`. */
  readonly value = model(0);
  readonly step = input(1);
  readonly markers = input<readonly number[]>([]);
  /**
   * Shown by default, as in the other three libraries: the dial's whole readout
   * is the angle, and a ring with no number in it says nothing.
   */
  readonly showValue = input<boolean, unknown>(true, {
    // Angular applies an `input()` default only when the input is *unbound*, so
    // `[showValue]="undefined"` would set undefined where the other three
    // libraries' parameter default applies. This makes an explicit undefined
    // mean the same thing, and leaves every other value to `booleanAttribute`.
    transform: (value) => (value === undefined ? true : booleanAttribute(value)),
  });
  readonly size = input<AngleSliderSize>("md");
  readonly disabledInput = input(false, { alias: "disabled", transform: booleanAttribute });
  private readonly formDisabled = signal(false);
  /** The `disabled` input, or a form that disabled the control. */
  override readonly disabled: Signal<boolean> = computed(
    () => this.disabledInput() || this.formDisabled(),
  );
  override readonly readOnly = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);

  /** Fired once, when the drag or the keypress ends. */
  readonly valueChangeEnd = output<number>();

  private readonly machine = nextMachineId();
  protected readonly rootId = `angle-slider:${this.machine}`;
  protected partId(part: string): string {
    return `${this.rootId}:${part}`;
  }

  private readonly appRef = inject(ApplicationRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly direction = injectDirection();

  /**
   * Where an angle is drawn. Under rtl the dial turns the other way, so 90
   * sits at nine o'clock: zag's `getDisplayAngle`. Values are unchanged.
   */
  protected displayAngle(value: number): number {
    return this.direction() === "rtl" ? mirrorAngle(value) : value;
  }

  protected readonly flag = stateFlag;
  private readonly dragging = signal(false);

  override readonly invalid = computed(() => !!this.error());
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.invalid());

  protected readonly hostClass = computed(() => angleSliderStyles({ size: this.size() }));
  protected readonly current = computed(() => clampAngle(this.value()));

  private readonly interactive = computed(() => !this.disabled() && !this.readOnly());

  /**
   * Zag's rule, which is not "focusable unless disabled".
   *
   * A read-only dial keeps its tab stop so the angle can still be read, and a
   * disabled one has none — but the test is `readOnly || interactive`, so a
   * control that is *both* disabled and read-only stays focusable. Odd, and
   * reproduced rather than tidied: the four libraries render the same element.
   */
  protected readonly thumbTabIndex = computed(() =>
    this.readOnly() || this.interactive() ? 0 : null,
  );

  protected markerState(marker: number): string {
    const value = this.current();
    if (marker < value) return "under-value";
    if (marker > value) return "over-value";
    return "at-value";
  }

  protected focusThumb(event: Event): void {
    if (!this.interactive()) return;
    event.preventDefault();
    this.thumbElement()?.focus(QUIET_FOCUS);
  }

  private thumbElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-part="thumb"]');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.interactive()) return;
    const multiplier = event.ctrlKey || event.metaKey ? 0.1 : event.shiftKey ? 10 : 1;
    const step = multiplier * this.step();
    let next: number | null = null;
    switch (logicalKey(event.key, this.direction())) {
      case "ArrowLeft":
      case "ArrowUp":
        next = snapAngleToStep(this.current() - step, step);
        break;
      case "ArrowRight":
      case "ArrowDown":
        next = snapAngleToStep(this.current() + step, step);
        break;
      case "Home":
        next = ANGLE_MIN;
        break;
      case "End":
        next = ANGLE_MAX;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.set(next);
    this.valueChangeEnd.emit(this.current());
    flushNow(this.appRef);
  }

  protected onControlPointerDown(event: PointerEvent): void {
    if (!this.interactive() || event.button !== 0) return;
    event.stopPropagation();
    // A frame later, as zag does: focused now, the thumb would lose it at once
    // to the mousedown that follows, which moves focus off the control.
    const view = (event.target as HTMLElement).ownerDocument.defaultView;
    view?.requestAnimationFrame(() =>
      this.thumbElement()?.focus({ ...QUIET_FOCUS, preventScroll: true }),
    );
    this.setFromPoint(event.clientX, event.clientY);

    // Followed on the document: a dial is small and a drag leaves it at once,
    // and the whole point of the gesture is that the pointer can circle it from
    // well outside.
    const document = (event.target as HTMLElement).ownerDocument;
    this.dragging.set(true);
    const move = (moved: PointerEvent) => this.setFromPoint(moved.clientX, moved.clientY);
    const stop = () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", stop);
      document.removeEventListener("pointercancel", stop);
      this.dragging.set(false);
      this.valueChangeEnd.emit(this.current());
      flushNow(this.appRef);
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", stop);
    document.addEventListener("pointercancel", stop);
  }

  private setFromPoint(clientX: number, clientY: number): void {
    const control = this.host.nativeElement.querySelector<HTMLElement>('[data-part="control"]');
    if (!control) return;
    const point = angleAtPoint(control.getBoundingClientRect(), { x: clientX, y: clientY });
    // The dial is drawn mirrored under rtl, so the point is read mirrored too.
    const angle = this.direction() === "rtl" ? mirrorAngle(point) : point;
    this.set(constrainAngle(angle, this.step()));
    flushNow(this.appRef);
  }

  private set(next: number): void {
    const clamped = clampAngle(next);
    if (clamped === this.current()) return;
    this.value.set(clamped);
    this.onChange(clamped);
  }
  // ── Forms ─────────────────────────────────────────────────────────────────

  protected onTouched: () => void = () => {};
  private onChange: (value: number) => void = () => {};

  writeValue(value: number | null): void {
    this.value.set(value ?? 0);
  }
  registerOnChange(fn: (value: number) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }

  /** A form reset brings back the starting angle; the model reports it, as a turn would. */
  protected readonly formResetTracker = formReset(
    () => this.value(),
    (start) => {
      this.set(start);
      flushNow(this.appRef);
    },
  );
}
