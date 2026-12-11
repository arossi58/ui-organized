/**
 * A waterfall's running total: each change starts where the last ended, and
 * a total bar rises from 0 to the sum so far.
 *
 * A total with a value of its own sets the running total to it instead, as an
 * opening balance does, and the changes after it count from there.
 */
import { round } from "../format.js";

export interface WaterfallEntry {
  /**
   * The change this step makes; missing counts as none. On a total, the
   * running total it sets; missing there, the sum so far.
   */
  value: number | null | undefined;
  /** A bar showing the sum so far, from 0, rather than a change. */
  total?: boolean;
}

export interface WaterfallStep {
  start: number;
  end: number;
  /** The change (`end - start`), or a total's sum. */
  value: number;
  kind: "increase" | "decrease" | "total";
}

export interface WaterfallLayout {
  steps: WaterfallStep[];
  /** The lowest and highest point any bar reaches, 0 among them. */
  extent: readonly [number, number];
}

export function waterfallSteps(entries: readonly WaterfallEntry[]): WaterfallLayout {
  let running = 0;
  let min = 0;
  let max = 0;
  const steps = entries.map((entry): WaterfallStep => {
    if (entry.total) {
      if (Number.isFinite(entry.value)) running = entry.value as number;
      min = Math.min(min, running);
      max = Math.max(max, running);
      return { start: 0, end: running, value: running, kind: "total" };
    }
    const change = Number.isFinite(entry.value) ? (entry.value as number) : 0;
    const start = running;
    running = round(running + change);
    min = Math.min(min, running);
    max = Math.max(max, running);
    return { start, end: running, value: change, kind: change < 0 ? "decrease" : "increase" };
  });
  return { steps, extent: [min, max] };
}
