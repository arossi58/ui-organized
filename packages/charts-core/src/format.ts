import type { ChartDatum, ChartIndexFormat, ChartIndexType, ChartValueFormat } from "./types.js";

/**
 * The locale a chart writes in when it is given none. Each adapter passes the
 * nearest LocaleProvider's locale (Angular's `LOCALE_ID`) when the `locale`
 * prop is unset, so this is what a chart with neither uses.
 */
export const CHART_LOCALE = "en-US";

/**
 * The locale to write in: the one given, else `CHART_LOCALE`. Never the
 * environment's own, which differs between a server and its readers and so
 * would make a server-rendered page fail to hydrate.
 */
export function chartLocale(locale?: string): string {
  return locale || CHART_LOCALE;
}

/**
 * What the index holds, read from the data rather than declared: numbers and
 * dates get a continuous axis, anything else is a category placed by position.
 *
 * A string that merely parses as a date (`"Q1"` does in some engines) stays a
 * category. Only real `Date` objects count as dates, and only real numbers count
 * as numbers, so the axis never changes kind because of how a label happens to
 * read.
 */
export function inferIndexType(data: readonly ChartDatum[], index: string): ChartIndexType {
  const values = data.map((row) => row[index]).filter((v) => v !== null && v !== undefined);
  if (values.length === 0) return "category";
  if (values.every((v) => v instanceof Date)) return "date";
  if (values.every((v) => typeof v === "number" && Number.isFinite(v))) return "number";
  return "category";
}

/** A value as text, through the series' format, then the chart's, then grouping. */
export function formatValue(
  value: number | null | undefined,
  format?: ChartValueFormat,
  locale?: string,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  if (typeof format === "function") return format(value);
  return new Intl.NumberFormat(chartLocale(locale), format).format(value);
}

/** A span as text, "12–18", each end in `format`; "–" where either end is missing. */
export function formatRange(
  lower: number | null | undefined,
  upper: number | null | undefined,
  format?: ChartValueFormat,
  locale?: string,
): string {
  if (!Number.isFinite(lower) || !Number.isFinite(upper)) return "–";
  return `${formatValue(lower, format, locale)}–${formatValue(upper, format, locale)}`;
}

/** An index value as text: a tick, a table row header, a readout title. */
export function formatIndex(
  value: unknown,
  type: ChartIndexType,
  format?: ChartIndexFormat,
  locale?: string,
): string {
  if (value === null || value === undefined) return "";
  if (typeof format === "function") return format(value);
  if (type === "date" && value instanceof Date) {
    return new Intl.DateTimeFormat(
      chartLocale(locale),
      (format as Intl.DateTimeFormatOptions) ?? { dateStyle: "medium" },
    ).format(value);
  }
  if (type === "number" && typeof value === "number") {
    return new Intl.NumberFormat(chartLocale(locale), format as Intl.NumberFormatOptions).format(
      value,
    );
  }
  return String(value);
}

/**
 * The value axis' tick text.
 *
 * In full under 10,000 (0 / 2,500 / 5,000) and compact once the axis reaches it
 * (0 / 10K / 20K), one style for the whole axis, so a reader never sees "8,000"
 * beside "12K". A chart `valueFormat` with options is honoured but made compact
 * on a large axis; a function is used as given.
 */
export function axisValueFormatter(
  maxAbs: number,
  format?: ChartValueFormat,
  locale?: string,
): (value: number) => string {
  if (typeof format === "function") return format;
  const compact = maxAbs >= 10_000;
  const options: Intl.NumberFormatOptions = compact
    ? { notation: "compact", maximumFractionDigits: 1, ...format }
    : { maximumFractionDigits: 2, ...format };
  const nf = new Intl.NumberFormat(chartLocale(locale), options);
  return (value) => nf.format(value);
}

/**
 * A value format that writes every tick apart from its neighbours.
 *
 * The axis' default keeps two fraction digits, so ticks a step of 0.005 or
 * 0.0025 apart would round to the same label ("0.02" twice). This raises the
 * digits to as many as the ticks need, in the units the format writes them
 * (a percentage's are a hundredfold). A function, or options that set the
 * digits themselves, are kept as given.
 */
export function tickPrecision(
  ticks: readonly number[],
  format?: ChartValueFormat,
): ChartValueFormat | undefined {
  if (typeof format === "function" || format?.maximumFractionDigits !== undefined) return format;
  const scale = format?.style === "percent" ? 100 : 1;
  const digits = Math.max(0, ...ticks.map((t) => fractionDigits(t * scale)));
  return digits > 2 ? { ...format, maximumFractionDigits: Math.min(digits, 20) } : format;
}

/** How many fraction digits it takes to write `value` exactly, up to 20. */
function fractionDigits(value: number): number {
  for (let digits = 0; digits < 20; digits++) {
    const scaled = round(value * 10 ** digits);
    if (Math.abs(scaled - Math.round(scaled)) < 1e-9) return digits;
  }
  return 20;
}

/** The largest absolute value any visible series reaches, for choosing the axis style. */
export function maxAbsValue(
  data: readonly ChartDatum[],
  keys: readonly string[],
  stacked = false,
): number {
  let max = 0;
  for (const row of data) {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      for (const key of keys) {
        const v = Number(row[key]);
        if (!Number.isFinite(v)) continue;
        if (v >= 0) pos += v;
        else neg += v;
      }
      max = Math.max(max, pos, -neg);
    } else {
      for (const key of keys) {
        const v = Math.abs(Number(row[key]));
        if (Number.isFinite(v)) max = Math.max(max, v);
      }
    }
  }
  return max;
}

/** The value axis' tick count, which `niceValueDomain` rounds to. */
export const VALUE_TICKS = 5;

/**
 * The value axis' domain: the visible series' extent (each row's sums when
 * stacked), with zero in it when the marks grow from zero, widened to whole
 * ticks. Unovis sets the domain to the raw extent, so the tallest mark rose past
 * the top gridline and the top of the scale went unlabelled. The ends are
 * multiples of the step d3 picks for `VALUE_TICKS` ticks, so both are ticks the
 * axis draws. `include` adds values the axis must reach though no mark does, a
 * reference line's target. An end in `fixed` is kept exactly; null when there is
 * nothing to plot, which leaves the domain to Unovis. `whole` keeps the step to
 * 1 or more, for values that are all whole numbers (`wholeValues`).
 */
export function niceValueDomain(
  data: readonly ChartDatum[],
  keys: readonly string[],
  {
    stacked = false,
    zero = false,
    include = [],
    whole = false,
  }: { stacked?: boolean; zero?: boolean; include?: readonly number[]; whole?: boolean } = {},
  fixed: readonly [number | undefined, number | undefined] = [undefined, undefined],
): [number, number] | null {
  let min = Infinity;
  let max = -Infinity;
  for (const row of data) {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      for (const key of keys) {
        const v = Number(row[key]);
        if (!Number.isFinite(v)) continue;
        if (v >= 0) pos += v;
        else neg += v;
      }
      min = Math.min(min, neg);
      max = Math.max(max, pos);
    } else {
      for (const key of keys) {
        const raw = row[key];
        const v = raw === null || raw === undefined || raw === "" ? NaN : Number(raw);
        if (!Number.isFinite(v)) continue;
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
  }
  if (!Number.isFinite(min)) return null;
  for (const v of include) {
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  if (zero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  return niceDomain(min, max, fixed, whole);
}

/**
 * `min` to `max` widened to whole steps of the value axis' ticks, as
 * `niceValueDomain` widens the data's extent. An end in `fixed` is kept
 * exactly; null when the span is empty.
 */
export function niceDomain(
  min: number,
  max: number,
  fixed: readonly [number | undefined, number | undefined] = [undefined, undefined],
  whole = false,
): [number, number] | null {
  let start = fixed[0] ?? min;
  let stop = fixed[1] ?? max;
  if (!(stop > start)) return null;
  // d3's `scale.nice()`: a coarser step can move the ends, so repeat until the
  // step settles.
  let previous = 0;
  for (let i = 0; i < 10; i++) {
    const step = valueStep(start, stop, whole);
    if (step === previous) break;
    if (fixed[0] === undefined) start = round(Math.floor(start / step) * step);
    if (fixed[1] === undefined) stop = round(Math.ceil(stop / step) * step);
    previous = step;
  }
  return [start, stop];
}

/**
 * The value axis' ticks across a domain from `niceValueDomain`: every multiple
 * of its step, so each gridline has its label. Unovis otherwise draws its grid
 * at twice the labels' tick count, which on some domains (-5 to 20) put
 * unlabelled lines between the labelled ones and none at the top end.
 */
export function valueTicks([start, stop]: readonly [number, number], whole = false): number[] {
  const step = valueStep(start, stop, whole);
  const ticks: number[] = [];
  for (let i = Math.ceil(start / step); i * step <= stop + step * 1e-9; i++) {
    ticks.push(round(i * step));
  }
  return ticks;
}

/**
 * The value axis' step. Over values that are all whole numbers (ranks,
 * counts), never less than 1: a tick at 1.5 names a value no mark can have.
 */
function valueStep(start: number, stop: number, whole: boolean): number {
  const step = tickStep(start, stop, VALUE_TICKS);
  return whole ? Math.max(1, step) : step;
}

/**
 * Whether every value the value axis shows is a whole number: each series'
 * values, `include` and the fixed ends. False when there are none.
 */
export function wholeValues(
  data: readonly ChartDatum[],
  keys: readonly string[],
  include: readonly (number | undefined)[] = [],
): boolean {
  let any = false;
  for (const row of data) {
    for (const key of keys) {
      const raw = row[key];
      if (raw === null || raw === undefined || raw === "") continue;
      const v = Number(raw);
      if (!Number.isFinite(v)) continue;
      if (!Number.isInteger(v)) return false;
      any = true;
    }
  }
  return any && include.every((v) => v === undefined || Number.isInteger(v));
}

/** d3's tick increment: 1, 2 or 5 times a power of ten, nearest `count` steps. */
function tickStep(start: number, stop: number, count: number): number {
  const raw = (stop - start) / count;
  const power = Math.floor(Math.log10(raw));
  const error = raw / 10 ** power;
  const factor =
    error >= Math.sqrt(50) ? 10 : error >= Math.sqrt(10) ? 5 : error >= Math.sqrt(2) ? 2 : 1;
  return factor * 10 ** power;
}

/** Drops the float noise a step below 1 leaves (0.30000000000000004). */
export const round = (value: number) => Number(value.toPrecision(12));
