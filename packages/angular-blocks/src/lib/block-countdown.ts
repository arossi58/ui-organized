import {
  Component,
  afterNextRender,
  computed,
  effect,
  input,
  signal,
  untracked,
  type Signal,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  COUNTDOWN_PARTS,
  countdownState,
  countdownTimerClass,
  startCountdown,
  type BlockCountdownData,
  type BlockCountdownPart,
  type CountdownState,
  type CountdownTimerSize,
  type CountdownTimerVariant,
} from "@ui-organized/blocks-core";

/** What a block's countdown is drawn from: what it shows, and the units it shows. */
export interface BlockCountdownClock {
  /**
   * What it shows: `null` until the page has loaded and the clock is read,
   * then the time left, and `ended` once it is over, which renders nothing,
   * its wrapper included.
   */
  readonly state: Signal<CountdownState | null>;
  /** Whether it is over: the block leaves its wrapper out. */
  readonly ended: Signal<boolean>;
  /** The units to show: the countdown's own, or days, hours, minutes and seconds. */
  readonly parts: Signal<BlockCountdownPart[]>;
}

/**
 * The clock behind a block's countdown, the shared one (`startCountdown`),
 * which reads the date on every tick and ends exactly at `to`. It starts only
 * once mounted, and again when the end or the units change: the server's
 * markup and the first render hold the countdown's place, so no time is
 * printed that the reader's clock then changes. Once it ends, on arrival or by
 * running out, it calls `complete` once.
 *
 * Call it in the block's constructor. Banner and DetailHeader share it, with
 * `BlockCountdown` below. Internal: not exported.
 */
export function blockCountdownClock(
  countdown: Signal<BlockCountdownData | undefined>,
  complete: () => void,
): BlockCountdownClock {
  const state = signal<CountdownState | null>(null);
  const mounted = signal(false);
  const end = computed(() => countdown()?.to);
  const parts = computed(() => [...(countdown()?.parts ?? COUNTDOWN_PARTS)]);
  // The units by value, so a new array of the same units doesn't restart it.
  const units = computed(() => parts().join(","));

  afterNextRender(() => mounted.set(true));
  effect((onCleanup) => {
    const to = end();
    units();
    if (!mounted()) return;
    untracked(() => {
      if (to === undefined) {
        state.set(null);
        return;
      }
      onCleanup(
        startCountdown({
          to,
          parts: parts(),
          onTick: (next) => state.set(next),
          onComplete: complete,
        }),
      );
    });
  });

  return {
    state: state.asReadonly(),
    ended: computed(() => state()?.ended === true),
    parts,
  };
}

/**
 * A block's countdown, on the wrapper the block gives its own class
 * (`block-banner__countdown`), in the library Timer's markup and classes: an
 * invisible timer at zero until the clock is read, then the running one at
 * the same size. The block leaves the wrapper out once the clock has `ended`.
 * Internal: not exported.
 *
 * ```html
 * @if (countdown() != null && !clock.ended()) {
 *   <div uioBlockCountdown class="block-banner__countdown" [clock]="clock" …></div>
 * }
 * ```
 */
@Component({
  selector: "div[uioBlockCountdown]",
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    @if (clock().state(); as state) {
      <ng-container *ngTemplateOutlet="timer; context: { $implicit: state }" />
    } @else {
      <!-- Holds the countdown's place until the clock is read: at zero. -->
      <span [class]="placeholderClass()" aria-hidden="true">
        <ng-container *ngTemplateOutlet="timer; context: { $implicit: placeholder() }" />
      </span>
    }
    <ng-template #timer let-view>
      <div data-scope="timer" data-part="root" [class]="timerClass()">
        <div
          role="timer"
          [attr.aria-label]="view.label"
          aria-atomic="true"
          data-scope="timer"
          data-part="area"
          class="timer__area"
        >
          @for (unit of view.units; track unit.type; let index = $index) {
            @if (index > 0) {
              <div
                aria-hidden="true"
                data-scope="timer"
                data-part="separator"
                class="timer__separator"
              >
                :
              </div>
            }
            <div class="timer__segment">
              <div
                data-scope="timer"
                data-part="item"
                [attr.data-type]="unit.type"
                [style.--value]="unit.value"
                class="timer__value"
              >
                {{ unit.text }}
              </div>
            </div>
          }
        </div>
      </div>
    </ng-template>
  `,
})
export class BlockCountdown {
  /** The block's clock, from `blockCountdownClock`. */
  readonly clock = input.required<BlockCountdownClock>();
  /** The block's own class for the invisible timer that holds the place before mount. */
  readonly placeholderClass = input.required<string>();
  /** How the block draws its timer, the placeholder and the running one alike. */
  readonly size = input<CountdownTimerSize>("md");
  readonly variant = input<CountdownTimerVariant>("default");

  protected readonly timerClass = computed(() => countdownTimerClass(this.size(), this.variant()));
  protected readonly placeholder = computed(() => countdownState(0, this.clock().parts()));
}
