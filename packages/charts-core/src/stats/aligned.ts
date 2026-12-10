/**
 * A second value axis whose ticks fall on the first one's gridlines.
 *
 * A composed chart's second axis has its own units (a rate beside a count), so
 * its numbers can't share the first axis' ticks; but two sets of gridlines
 * would leave the reader matching each mark to the wrong one. So the second
 * axis takes as many steps as the first, of a round size of its own (1, 2,
 * 2.5 or 5 times a power of ten), from a round start that covers its data, and
 * its values are drawn by mapping them into the first axis' units.
 *
 * With `zero`, the second axis' 0 sits on the first axis' 0 gridline, so
 * bars from 0 and a line that crosses 0 agree where nothing is. When the
 * first axis has 0 at an end and the second has values beyond it, the two
 * zeros can't share a gridline; the second axis then covers its data
 * without that.
 */
import { round, valueTicks, VALUE_TICKS } from "../format.js";

export interface AlignedAxis {
  /** The second axis' domain: as many steps as the first's. */
  domain: readonly [number, number];
  /** Its ticks, one on each of the first axis' gridlines. */
  ticks: number[];
  /** A second-axis value in the first axis' units, where it is drawn. */
  toPrimary(value: number): number;
}

const FACTORS = [1, 2, 2.5, 5];

export function alignedAxis(
  primary: readonly [number, number],
  extent: readonly [number, number],
  { zero = false }: { zero?: boolean } = {},
): AlignedAxis {
  const primaryTicks = valueTicks(primary);
  const steps = Math.max(1, primaryTicks.length - 1 || VALUE_TICKS);
  let [low, high] = extent;
  if (zero) {
    low = Math.min(low, 0);
    high = Math.max(high, 0);
  }
  if (low === high) high = low + (Math.abs(low) || 1);
  const zeroAt = zero ? primaryTicks.findIndex((t) => t === 0) : -1;

  const fit = (aligned: boolean) => {
    const raw = (high - low) / steps;
    let power = Math.floor(Math.log10(raw));
    for (let tries = 0; tries < 40; tries++, power++) {
      for (const factor of FACTORS) {
        const step = round(factor * 10 ** power);
        const start = aligned ? round(-zeroAt * step) : round(Math.floor(low / step) * step);
        if (start <= low && round(start + steps * step) >= high) return { start, step };
      }
    }
    return null;
  };
  const { start, step } = (zeroAt >= 0 ? fit(true) : null) ?? fit(false)!;
  const end = round(start + steps * step);
  const [p0, p1] = primary;
  return {
    domain: [start, end],
    ticks: Array.from({ length: steps + 1 }, (_, i) => round(start + i * step)),
    toPrimary: (value) => p0 + ((value - start) * (p1 - p0)) / (end - start),
  };
}
