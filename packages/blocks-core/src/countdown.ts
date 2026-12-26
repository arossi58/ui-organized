/**
 * The countdown Banner and DetailHeader share: what it is drawn from, the
 * units it shows, its arithmetic, and the clock that runs it.
 *
 * The blocks draw the countdown themselves, in the library Timer's markup and
 * classes (`timerStyles`, Timer.css), rather than rendering the Timer: zag's
 * Timer machine counts elapsed `performance.now()` from a start read once, so
 * a computer that sleeps leaves it behind, and it reports the end a tick after
 * reaching it. `startCountdown` reads the date on every tick instead. The
 * standalone Timer is unchanged.
 */
import type { BlockBannerCountdownData } from "./showcase.js";

/** A countdown a block shows: when it ends, and the units it shows. */
export type BlockCountdownData = BlockBannerCountdownData;

/** One unit a countdown shows. */
export type BlockCountdownPart = NonNullable<BlockCountdownData["parts"]>[number];

/** The units a countdown shows when it names none: days, hours, minutes and seconds. */
export const COUNTDOWN_PARTS: readonly BlockCountdownPart[] = [
  "days",
  "hours",
  "minutes",
  "seconds",
];

const SECOND = 1000;

/** The library Timer's sizes, which a block draws its countdown at. */
export type CountdownTimerSize = "sm" | "md" | "lg";

/** The library Timer's looks: plain digits, or each unit on its own tile. */
export type CountdownTimerVariant = "default" | "boxed";

/**
 * The class of a countdown's root: the library Timer's (`timerStyles` in
 * @ui-organized/core) at `size` and `variant`, so its stylesheet (Timer.css)
 * draws the countdown as it draws the Timer.
 *
 * Under it the block writes the Timer's markup, with the Timer's classes and
 * parts: `div.timer__area[role=timer]`, then per unit a
 * `div.timer__segment > div.timer__value`, with a `div.timer__separator`
 * between units.
 */
export function countdownTimerClass(
  size: CountdownTimerSize = "md",
  variant: CountdownTimerVariant = "default",
): string {
  return `timer timer--${size} timer--${variant}`;
}

/**
 * The milliseconds from `now` until `to`, never less than none.
 *
 * `to` is an ISO 8601 date-time (`Date.parse` reads it) or milliseconds since
 * the epoch, as `BlockCountdownData` says. One that can't be read, or is
 * past, gives 0: the countdown has ended. A fraction of a millisecond is
 * dropped, so the result is a whole number.
 */
export function countdownRemaining(to: string | number, now: number): number {
  const end = typeof to === "number" ? to : Date.parse(to);
  if (!Number.isFinite(end) || !Number.isFinite(now)) return 0;
  return Math.max(Math.floor(end - now), 0);
}

/** One unit of a countdown, as the block draws it. */
export interface CountdownUnit {
  /** Which unit: the item's `data-type`. */
  type: BlockCountdownPart;
  /** Its value, unpadded: the item's `--value`. */
  value: number;
  /** Its value as shown, two digits at least: `"05"`. */
  text: string;
}

/** What a countdown shows at one moment. */
export interface CountdownState {
  /** The milliseconds left, never less than none. */
  remaining: number;
  /** Whether it has ended: nothing is left to show, and the block draws nothing. */
  ended: boolean;
  /** The units asked for, in order. */
  units: CountdownUnit[];
  /**
   * The timer's accessible name, as the library Timer gives it: every unit,
   * whichever are shown, as `"2 days 04:05:06"`.
   */
  label: string;
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * What a countdown shows with `remaining` milliseconds left: the values of
 * `parts`, in whole seconds rounded up, so a five-second countdown shows 5 at
 * its start, 1 through its last second, and reaches zero only at its end.
 *
 * The units carry and pad as the library Timer's do. Each is its own share of
 * the time left: days are every whole day, hours wrap at 24, minutes and
 * seconds at 60, whether or not a larger unit is shown. Each shows two digits
 * at least, days included. `countdownState(0, parts)` is the placeholder the
 * block holds the countdown's place with before mount.
 */
export function countdownState(
  remaining: number,
  parts: readonly BlockCountdownPart[] = COUNTDOWN_PARTS,
): CountdownState {
  const left = Number.isFinite(remaining) ? Math.max(remaining, 0) : 0;
  const total = Math.ceil(left / SECOND);
  const values: Record<BlockCountdownPart, number> = {
    days: Math.floor(total / 86_400),
    hours: Math.floor(total / 3_600) % 24,
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
  return {
    remaining: left,
    ended: total === 0,
    units: parts.map((type) => ({ type, value: values[type], text: pad(values[type]) })),
    label: `${values.days} days ${pad(values.hours)}:${pad(values.minutes)}:${pad(values.seconds)}`,
  };
}

/** What `startCountdown` runs. */
export interface CountdownOptions {
  /** When it ends, as `BlockCountdownData.to` says. */
  to: string | number;
  /** The units to show. Defaults to days, hours, minutes and seconds. */
  parts?: readonly BlockCountdownPart[];
  /**
   * Called with what to show: at once, then each time it changes, the last
   * time with nothing left (`ended`).
   */
  onTick: (state: CountdownState) => void;
  /** Called once, at the end: straight after the last `onTick`. */
  onComplete?: () => void;
}

/** The timer and the page's events the clock uses, each optional: none of them exists on a server. */
interface ClockGlobals {
  setTimeout?: (callback: () => void, ms: number) => unknown;
  clearTimeout?: (handle: never) => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  document?: {
    addEventListener?: (type: string, listener: () => void) => void;
    removeEventListener?: (type: string, listener: () => void) => void;
  };
}

/**
 * Run a countdown to `to`, and return the function that stops it.
 *
 * It reads the date (`Date.now()`) on every tick rather than counting the time
 * it has run, so a tab the browser throttled, or a computer that slept, shows
 * the right time on its next tick. Each tick is a timeout to the next moment
 * the value shown changes, the next whole second of the time left, so it never
 * drifts, and the last falls on `to` itself: `onTick` with `ended` and then
 * `onComplete`, once, the moment it reaches zero. It also reads the date
 * straight away when the page is shown again (`visibilitychange`,
 * `pageshow`), so waking a computer corrects it at once.
 *
 * Ended already, or with a `to` it can't read, it calls `onTick` with
 * `ended` and `onComplete` before it returns.
 *
 * Start it once mounted, never on a server: what it shows depends on the
 * reader's clock. To change `to` or `parts`, stop it and start another; that
 * holds after it has ended too. `stop` clears its timeout and its listeners,
 * and calls nothing after; calling it again does nothing.
 */
export function startCountdown({
  to,
  parts = COUNTDOWN_PARTS,
  onTick,
  onComplete,
}: CountdownOptions): () => void {
  const env = globalThis as unknown as ClockGlobals;
  let stopped = false;
  let handle: unknown;
  /** The whole seconds last shown, so a tick that changes nothing calls nothing. */
  let shown: number | undefined;

  function clear() {
    if (handle === undefined) return;
    env.clearTimeout?.(handle as never);
    handle = undefined;
  }

  function stop() {
    if (stopped) return;
    stopped = true;
    clear();
    env.document?.removeEventListener?.("visibilitychange", tick);
    env.removeEventListener?.("pageshow", tick);
  }

  function tick() {
    if (stopped) return;
    clear();
    const left = countdownRemaining(to, Date.now());
    const seconds = Math.ceil(left / SECOND);
    const changed = seconds !== shown;
    shown = seconds;
    if (left === 0) {
      // Stopped first, so nothing either callback does can tick it again.
      stop();
      onTick(countdownState(0, parts));
      onComplete?.();
      return;
    }
    if (changed) onTick(countdownState(left, parts));
    // `onTick` may have stopped it.
    if (stopped || typeof env.setTimeout !== "function") return;
    handle = env.setTimeout(tick, left % SECOND || SECOND);
  }

  env.document?.addEventListener?.("visibilitychange", tick);
  env.addEventListener?.("pageshow", tick);
  tick();
  return stop;
}
