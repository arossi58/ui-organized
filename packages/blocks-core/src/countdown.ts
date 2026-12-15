/**
 * The countdown Banner and DetailHeader share, through the library's Timer:
 * what it is drawn from, the units it shows, and its arithmetic.
 */
import type { BlockBannerCountdownData } from "./showcase.js";

/** A countdown a block shows, through Timer: when it ends, and the units it shows. */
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

/**
 * The milliseconds from `now` until `to`, never less than none.
 *
 * `to` is an ISO 8601 date-time (`Date.parse` reads it) or milliseconds since
 * the epoch, as `BlockCountdownData` says. One that can't be read, or is
 * past, gives 0: the countdown has ended. A fraction of a millisecond is
 * dropped, so the result is a whole number Timer can start from.
 */
export function countdownRemaining(to: string | number, now: number): number {
  const end = typeof to === "number" ? to : Date.parse(to);
  if (!Number.isFinite(end) || !Number.isFinite(now)) return 0;
  return Math.max(Math.floor(end - now), 0);
}
