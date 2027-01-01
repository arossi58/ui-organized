/**
 * Times on a chart's axis: reading them from the data, ticking an axis that
 * runs across them, and writing a span between two of them.
 *
 * A time is a number of ms since the epoch, as Unovis' scales take it. The
 * ticks fall on whole hours, days, weeks (Mondays), months or years in the
 * reader's own time zone, never at a round number of ms, so a tick on a day
 * is that day's midnight and its label names it exactly.
 */
import { chartLocale } from "./format.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * A field's value as a time: a `Date`, a number of ms since the epoch, or a
 * date string. A string holding only a date (`2026-03-03`) is that day's
 * local midnight, as a `Date` made from its parts is, not UTC's, which
 * `Date.parse` would make it and which is the day before west of Greenwich.
 * Anything else, or an invalid date, is null.
 */
export function toTime(value: unknown): number | null {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? time : null;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    const time = day
      ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])).getTime()
      : Date.parse(value);
    return Number.isFinite(time) ? time : null;
  }
  return null;
}

/** Whether a time is a local midnight: a whole day, with no hour to write. */
export function isMidnight(time: number): boolean {
  const d = new Date(time);
  return (
    d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getMilliseconds() === 0
  );
}

type TimeUnit = "hour" | "day" | "week" | "month" | "year";

/** A tick interval: a whole number of one unit. */
interface TimeInterval {
  unit: TimeUnit;
  step: number;
}

/** About how long each unit is, for guessing how many ticks an interval makes. */
const UNIT_SIZE: Record<TimeUnit, number> = {
  hour: HOUR,
  day: DAY,
  week: 7 * DAY,
  month: 30.44 * DAY,
  year: 365.25 * DAY,
};

const INTERVALS: TimeInterval[] = [
  { unit: "hour", step: 1 },
  { unit: "hour", step: 3 },
  { unit: "hour", step: 6 },
  { unit: "hour", step: 12 },
  { unit: "day", step: 1 },
  { unit: "day", step: 2 },
  { unit: "week", step: 1 },
  { unit: "week", step: 2 },
  { unit: "month", step: 1 },
  { unit: "month", step: 2 },
  { unit: "month", step: 3 },
  { unit: "month", step: 6 },
  { unit: "year", step: 1 },
  { unit: "year", step: 2 },
  { unit: "year", step: 5 },
  { unit: "year", step: 10 },
  { unit: "year", step: 25 },
  { unit: "year", step: 50 },
  { unit: "year", step: 100 },
];

/** The first whole interval at or before `time`, in local time. */
function floorTo(time: number, { unit, step }: TimeInterval): Date {
  const d = new Date(time);
  if (unit === "hour") {
    d.setHours(d.getHours() - (d.getHours() % step), 0, 0, 0);
    return d;
  }
  d.setHours(0, 0, 0, 0);
  if (unit === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (unit === "month") d.setMonth(d.getMonth() - (d.getMonth() % step), 1);
  if (unit === "year") d.setFullYear(d.getFullYear() - (d.getFullYear() % step), 0, 1);
  return d;
}

/** One interval on from `d`, in local time, so a day across a clock change is still a day. */
function advance(d: Date, { unit, step }: TimeInterval): void {
  if (unit === "hour") d.setHours(d.getHours() + step);
  else if (unit === "day") d.setDate(d.getDate() + step);
  else if (unit === "week") d.setDate(d.getDate() + 7 * step);
  else if (unit === "month") d.setMonth(d.getMonth() + step);
  else d.setFullYear(d.getFullYear() + step);
}

function ticksOf(from: number, to: number, interval: TimeInterval): number[] {
  const ticks: number[] = [];
  const d = floorTo(from, interval);
  // Days and weeks step from the first whole one inside the span; the rest
  // stay on their own multiples (every third hour, every quarter).
  const toFirst =
    interval.unit === "day" || interval.unit === "week" ? { ...interval, step: 1 } : interval;
  while (d.getTime() < from) advance(d, toFirst);
  for (let guard = 0; d.getTime() <= to && guard < 1000; guard++) {
    ticks.push(d.getTime());
    advance(d, interval);
  }
  return ticks;
}

export interface TimeTicks {
  values: number[];
  /** A tick's label, as short as its interval allows: "Mar 3", "Mar", "2026". */
  format: (time: number) => string;
}

/**
 * Ticks for a time axis from `from` to `to`: the finest whole interval that
 * puts no more than `count` ticks on it, each labelled to that interval.
 */
export function timeTicks(
  [from, to]: readonly [number, number],
  count: number,
  locale?: string,
): TimeTicks {
  const span = Math.max(0, to - from);
  let interval = INTERVALS[INTERVALS.length - 1]!;
  let values: number[] = [];
  for (const candidate of INTERVALS) {
    // Skip an interval that would plainly make far too many ticks unbuilt.
    if (span / (UNIT_SIZE[candidate.unit] * candidate.step) > count + 1) continue;
    const ticks = ticksOf(from, to, candidate);
    if (ticks.length <= count) {
      interval = candidate;
      values = ticks;
      break;
    }
  }
  if (!values.length) values = ticksOf(from, to, interval);
  const year = (t: number) => new Date(t).getFullYear();
  const date = (t: number) => new Date(t).toDateString();
  const oneYear = values.every((t) => year(t) === year(values[0]!));
  const oneDay = values.every((t) => date(t) === date(values[0]!));
  const options: Intl.DateTimeFormatOptions =
    interval.unit === "hour"
      ? !oneDay
        ? { month: "short", day: "numeric", hour: "numeric" }
        : { hour: "numeric" }
      : interval.unit === "day" || interval.unit === "week"
        ? { month: "short", day: "numeric" }
        : interval.unit === "month"
          ? oneYear
            ? { month: "short" }
            : { month: "short", year: "numeric" }
          : { year: "numeric" };
  const text = new Intl.DateTimeFormat(chartLocale(locale), options);
  return { values, format: (time) => text.format(new Date(time)) };
}

/**
 * How long from one time to another, in the largest unit it fills: "4 days",
 * "1.5 days", "6 hours", "45 minutes". From one local midnight to another
 * counts whole days, so a week across a clock change is still 7 days.
 */
export function formatDuration(from: number, to: number, locale?: string): string {
  const ms = to - from;
  if (!Number.isFinite(ms) || ms < 0) return "–";
  const unit = (name: "day" | "hour" | "minute", value: number) =>
    new Intl.NumberFormat(chartLocale(locale), {
      style: "unit",
      unit: name,
      unitDisplay: "long",
      maximumFractionDigits: 1,
    }).format(value);
  if (isMidnight(from) && isMidnight(to)) return unit("day", Math.round(ms / DAY));
  if (ms >= DAY) return unit("day", ms / DAY);
  if (ms >= HOUR) return unit("hour", ms / HOUR);
  return unit("minute", ms / 60_000);
}
