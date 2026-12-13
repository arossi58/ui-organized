import {
  Component,
  afterNextRender,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
  type Signal,
} from "@angular/core";
import { UioTimer } from "@ui-organized/angular";
import {
  COUNTDOWN_PARTS,
  countdownRemaining,
  type BlockCountdownData,
  type BlockCountdownPart,
} from "@ui-organized/blocks-core";

type TimerSize = ReturnType<UioTimer["size"]>;
type TimerVariant = ReturnType<UioTimer["variant"]>;

/** What a block's countdown is drawn from: the time left, and the units it shows. */
export interface BlockCountdownClock {
  /**
   * What is left, in milliseconds: `null` until the page has loaded and the
   * clock is read, and 0 once the countdown is over, which renders nothing,
   * its wrapper included.
   */
  readonly remaining: Signal<number | null>;
  /** The units to show: the countdown's own, or days, hours, minutes and seconds. */
  readonly parts: Signal<BlockCountdownPart[]>;
}

/**
 * The clock behind a block's countdown, which is read only once mounted, and
 * again when the end changes: the server's markup and the first render hold
 * the countdown's place, so no time is printed that the reader's clock then
 * changes. Ended on arrival, it calls `complete` once.
 *
 * Call it in the block's constructor. Banner and DetailHeader share it, with
 * `BlockCountdown` below. Internal: not exported.
 */
export function blockCountdownClock(
  countdown: Signal<BlockCountdownData | undefined>,
  complete: () => void,
): BlockCountdownClock {
  const remaining = signal<number | null>(null);
  const mounted = signal(false);
  const end = computed(() => countdown()?.to);

  afterNextRender(() => mounted.set(true));
  effect(() => {
    const to = end();
    if (!mounted()) return;
    untracked(() => {
      if (to === undefined) {
        remaining.set(null);
        return;
      }
      const left = countdownRemaining(to, Date.now());
      remaining.set(left);
      if (left === 0) complete();
    });
  });

  return {
    remaining: remaining.asReadonly(),
    parts: computed(() => [...(countdown()?.parts ?? COUNTDOWN_PARTS)]),
  };
}

/**
 * A block's countdown, on the wrapper the block gives its own class
 * (`block-banner__countdown`): an invisible Timer at zero, never started,
 * until the clock is read, then the running Timer at the same size. The block
 * leaves the wrapper out once `remaining` is 0. Internal: not exported.
 *
 * ```html
 * @if (countdown() != null && clock.remaining() !== 0) {
 *   <div uioBlockCountdown class="block-banner__countdown" [clock]="clock" …></div>
 * }
 * ```
 */
@Component({
  selector: "div[uioBlockCountdown]",
  standalone: true,
  imports: [UioTimer],
  template: `
    @if (clock().remaining() === null) {
      <!-- Holds the countdown's place until the clock is read: at zero, never started. -->
      <span [class]="placeholderClass()" aria-hidden="true">
        <div uioTimer [parts]="clock().parts()" [size]="size()" [variant]="variant()"></div>
      </span>
    } @else {
      @for (start of [clock().remaining()!]; track start) {
        <div
          uioTimer
          [countdown]="true"
          [startMs]="start"
          [targetMs]="0"
          [autoStart]="true"
          [parts]="clock().parts()"
          [size]="size()"
          [variant]="variant()"
          (complete)="complete.emit()"
        ></div>
      }
    }
  `,
})
export class BlockCountdown {
  /** The block's clock, from `blockCountdownClock`. */
  readonly clock = input.required<BlockCountdownClock>();
  /** The block's own class for the invisible Timer that holds the place before mount. */
  readonly placeholderClass = input.required<string>();
  /** How the block draws its Timer, the placeholder and the running one alike. */
  readonly size = input<TimerSize>("md");
  readonly variant = input<TimerVariant>("default");

  /** The running countdown reached zero. */
  readonly complete = output<void>();
}
