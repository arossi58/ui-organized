// The text of a date field: what it shows, and reading back what is typed.
//
// A date field shows a two-digit day and month and a four-digit year, in the
// order, separators and digits of its locale, and always in the Gregorian
// calendar, because the grid of days under it is Gregorian. So a Persian field
// shows the Gregorian date in Persian digits, never the Solar Hijri one, and a
// Thai field shows 2026, not the Buddhist 2569. Typed text is read back the
// same way, as a Gregorian date.
//
// No `Date` is ever built from the text, so no time zone can move the day: an
// ISO date is always that local day.
//
// The week's first day and its weekend are here too, so the one library that
// draws its own grid (Angular) starts its weeks where Ark's grid does.

import type { YMD } from "./dateUtils.js";

type Part = "day" | "month" | "year";

/** Left-to-right, right-to-left and Arabic letter marks, and the other directional controls. */
const BIDI = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;
/** ISO `YYYY-MM-DD`, read the same in every locale. */
const ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
/**
 * A word. It may carry punctuation after a letter, as "avr.", ca-ES's "d’abril"
 * and hi-IN's "दिस॰" do, and joiners.
 */
const WORD = /[\p{L}\p{M}][\p{L}\p{M}\p{P}\u200c\u200d]*/gu;
/** A run of digits, a word, space, or one other character. */
const TOKEN = new RegExp(`(\\d+)|(${WORD.source})|(\\s+)|(.)`, "gsu");
/** The most words a month's name takes, as ga-IE's "Meán Fómhair". */
const NAME_WORDS = 3;
/** Separators every locale may use, besides the ones its own formats use. */
const SEPARATORS = "/.-,";

const FIELD: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" };

/** `day` at midnight UTC, the instant the formatters below show as that day. */
function utcDay(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month, day);
  return date;
}

function gregorian(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat(locale, { ...options, calendar: "gregory", timeZone: "UTC" });
}

/** How one locale's date text is read. */
interface Reading {
  field: Intl.DateTimeFormat;
  /** Each of the locale's own digits, as the Latin one. */
  digits: Map<string, string>;
  /** Day, month and year as the field shows them. */
  order: Part[];
  /**
   * Their order when the month is a number with a word beside it, as zh-HK's
   * "2026年4月3日", whose field shows "03/04/2026".
   */
  wordOrder?: Part[];
  /** With the month written out, whether the day comes before the year. */
  dayBeforeYear: boolean;
  /**
   * Whether ISO is read before the locale's own order. Not where the field
   * itself shows a year first with hyphens in another order, as ky-KG's
   * "2026-03-04" for 3 April: what the field shows has to read back.
   */
  isoFirst: boolean;
  /** Month names, long and short, as `normalize` has them, to the month (0 to 11). */
  months: Map<string, number>;
  /** Words the locale's own formats put around the numbers, such as bg-BG's "г.". */
  words: Set<string>;
  /** Characters allowed between the parts, besides space. */
  separators: Set<string>;
}

const readings = /* @__PURE__ */ new Map<string, Reading>();

function normalize(word: string, locale: string): string {
  return word
    .normalize("NFKC")
    .toLocaleLowerCase(locale)
    .replace(/[^\p{L}\p{M}]/gu, "");
}

/** The words in `text`, split as typed text is and as `normalize` has them. */
function wordsOf(text: string, locale: string): string[] {
  return (text.match(WORD) ?? []).map((word) => normalize(word, locale));
}

const isPart = (type: string): type is Part =>
  type === "day" || type === "month" || type === "year";

/**
 * A month as a formatted date has it: the part itself and, when a literal runs
 * straight into it, the whole word, such as the "באפריל" of he-IL.
 */
function monthForms(parts: Intl.DateTimeFormatPart[]): string[] {
  const at = parts.findIndex((part) => part.type === "month");
  const month = parts[at];
  if (!month) return [];
  const before = parts[at - 1];
  const after = parts[at + 1];
  const prefix =
    before?.type === "literal" ? (/[\p{L}\p{M}]*$/u.exec(before.value)?.[0] ?? "") : "";
  const suffix = after?.type === "literal" ? (/^[\p{L}\p{M}]*/u.exec(after.value)?.[0] ?? "") : "";
  return [month.value, prefix + month.value + suffix];
}

function reading(locale: string): Reading {
  const cached = readings.get(locale);
  if (cached) return cached;

  const field = gregorian(locale, FIELD);
  const written = (["long", "short"] as const).map((month) =>
    gregorian(locale, { day: "numeric", month, year: "numeric" }),
  );

  // The locale's digits, as its numbers and as its dates write them.
  const digits = new Map<string, string>();
  Array.from(new Intl.NumberFormat(locale, { useGrouping: false }).format(1234567890)).forEach(
    (char, index) => digits.set(char, String((index + 1) % 10)),
  );
  const days = gregorian(locale, { day: "numeric" });
  for (let day = 1; day <= 10; day++) {
    const shown = days
      .formatToParts(utcDay(2026, 0, day))
      .find((part) => part.type === "day")?.value;
    const last = shown ? Array.from(shown).at(-1) : undefined;
    if (last) digits.set(last, String(day % 10));
  }

  const sample = utcDay(2026, 3, 3);
  const order = field
    .formatToParts(sample)
    .map((part) => part.type)
    .filter(isPart);
  const long = written[0]!.formatToParts(sample);
  const longOrder = long.map((part) => part.type).filter(isPart);
  const numberedMonth = /\p{Nd}/u.test(long.find((part) => part.type === "month")?.value ?? "");
  const shownSample = ISO.exec(latinize(field.format(sample), digits));

  const words = new Set<string>();
  const separators = new Set(SEPARATORS);
  const months = new Map<string, number>();
  const ambiguous = new Set<string>();
  for (let month = 0; month < 12; month++) {
    const date = utcDay(2026, month, 15);
    // Literals can change with the month, as ca-ES's "d’abril" beside "de maig".
    for (const format of [field, ...written]) {
      for (const part of format.formatToParts(date)) {
        if (part.type !== "literal") continue;
        for (const word of wordsOf(part.value, locale)) words.add(word);
        for (const char of part.value.replace(BIDI, "")) {
          if (!/[\p{L}\p{M}\p{N}\s]/u.test(char)) separators.add(char);
        }
      }
    }
    for (const [index, style] of (["long", "short"] as const).entries()) {
      const forms = [
        gregorian(locale, { month: style }).format(date),
        ...monthForms(written[index]!.formatToParts(date)),
      ];
      for (const form of forms) {
        // A month written with its number, such as ko-KR's "4월", is read as
        // that number; the word beside it is one to skip.
        if (/\p{Nd}/u.test(form)) {
          for (const word of wordsOf(form, locale)) words.add(word);
          continue;
        }
        const name = normalize(form, locale);
        if (!name) continue;
        const seen = months.get(name);
        if (seen === undefined) months.set(name, month);
        else if (seen !== month) ambiguous.add(name);
      }
    }
  }
  for (const name of ambiguous) months.delete(name);
  for (const name of months.keys()) words.delete(name);

  const result: Reading = {
    field,
    digits,
    order,
    wordOrder: numberedMonth && longOrder.length === 3 ? longOrder : undefined,
    dayBeforeYear: longOrder.indexOf("day") < longOrder.indexOf("year"),
    isoFirst: !shownSample || (shownSample[2] === "04" && shownSample[3] === "03"),
    months,
    words,
    separators,
  };
  readings.set(locale, result);
  return result;
}

/** `text` with the locale's digits as Latin ones and no bidi marks. */
function latinize(text: string, digits: Map<string, string>): string {
  return Array.from(text.normalize("NFKC").replace(BIDI, ""), (char) => digits.get(char) ?? char)
    .join("")
    .trim();
}

function daysInMonth(year: number, month: number): number {
  return utcDay(year, month + 1, 0).getUTCDate();
}

/**
 * A typed year: four digits from 1000, or two. Two are the current century's,
 * unless that is more than ten years ahead, when they are the last century's.
 * That is zag's `normalizeYear`, how React, Vue and Svelte read them before.
 */
function fullYear(text: string, currentYear: number): number | null {
  if (text.length === 4) {
    const year = Number(text);
    return year >= 1000 ? year : null;
  }
  if (text.length !== 2) return null;
  const year = Math.floor(currentYear / 100) * 100 + Number(text);
  return year > currentYear + 10 ? year - 100 : year;
}

function toDay(yearText: string, month: number, dayText: string, currentYear: number): YMD | null {
  const year = fullYear(yearText, currentYear);
  if (year === null || dayText.length > 2 || month < 0 || month > 11) return null;
  const day = Number(dayText);
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return { year, month, day };
}

/**
 * Read a date typed into a date field, or `null` for text that is not one.
 *
 * It reads:
 *
 * - ISO `YYYY-MM-DD`, in any locale;
 * - the day, month and year in the order the field shows them, with any
 *   separators, such as `03/04/2026` in en-GB and `03.04.2026` in de-DE;
 * - the month written out, long or short, such as `April 3, 2026` in en-US.
 *   A four-digit number beside it is the year wherever it is; otherwise the
 *   day and year take the locale's order.
 *
 * In the locale's own digits or in Latin ones, with any bidi marks. Every part
 * is needed: `04/03` is not a date. The year is four digits from 1000 or two
 * (see `fullYear`), and an impossible day, such as 31 February, is `null`.
 * The date is Gregorian whatever the locale's own calendar is.
 *
 * `currentYear` decides two-digit years, and is this year unless given.
 */
export function readTypedDate(
  text: string,
  locale: string,
  currentYear: number = new Date().getFullYear(),
): YMD | null {
  const { digits, order, wordOrder, dayBeforeYear, isoFirst, months, words, separators } =
    reading(locale);
  const latin = latinize(text, digits);
  if (!latin) return null;

  const iso = isoFirst ? ISO.exec(latin) : null;
  if (iso) {
    const [, year, month, day] = iso;
    return toDay(year!, Number(month) - 1, day!, currentYear);
  }

  const tokens: { number?: string; word?: string; space?: true }[] = [];
  for (const [, number, word, space, other] of latin.matchAll(TOKEN)) {
    if (number !== undefined) tokens.push({ number });
    else if (word !== undefined) tokens.push({ word: normalize(word, locale) });
    else if (space !== undefined) tokens.push({ space: true });
    else if (other !== undefined && !separators.has(other)) return null;
  }

  /** The month named by up to `NAME_WORDS` words from `at`, apart only by space, and the last word's index. */
  const nameAt = (at: number): [number, number] | null => {
    let name = "";
    let found: [number, number] | null = null;
    for (let index = at, count = 0; index < tokens.length && count < NAME_WORDS; index++) {
      const token = tokens[index]!;
      if (token.space) continue;
      if (token.word === undefined) break;
      name += token.word;
      count++;
      const month = months.get(name);
      if (month !== undefined) found = [month, index];
    }
    return found;
  };

  const numbers: string[] = [];
  const named: number[] = [];
  let worded = false;
  for (let index = 0; index < tokens.length; index++) {
    const { number, word } = tokens[index]!;
    if (number !== undefined) numbers.push(number);
    if (word === undefined) continue;
    const name = nameAt(index);
    if (name) {
      named.push(name[0]);
      index = name[1];
    } else if (words.has(word)) worded = true;
    else return null;
  }

  if (named.length > 1) return null;
  if (named.length === 1) {
    const [a, b] = numbers;
    if (numbers.length !== 2 || a === undefined || b === undefined) return null;
    if (a.length === 4 && b.length <= 2) return toDay(a, named[0]!, b, currentYear);
    if (b.length === 4 && a.length <= 2) return toDay(b, named[0]!, a, currentYear);
    if (a.length > 2 || b.length > 2) return null;
    return dayBeforeYear
      ? toDay(b, named[0]!, a, currentYear)
      : toDay(a, named[0]!, b, currentYear);
  }

  const parts = worded && wordOrder ? wordOrder : order;
  if (numbers.length !== 3 || parts.length !== 3) return null;
  const at = (part: Part) => numbers[parts.indexOf(part)]!;
  const month = at("month");
  if (month.length > 2) return null;
  return toDay(at("year"), Number(month) - 1, at("day"), currentYear);
}

/**
 * A day as a date field shows it: a two-digit day and month and a four-digit
 * year in the locale's order and digits, in the Gregorian calendar.
 */
export function formatTypedDate(day: YMD, locale: string): string {
  return reading(locale).field.format(utcDay(day.year, day.month, day.day));
}

const PLACEHOLDER: Partial<Record<string, string>> = { day: "dd", month: "mm", year: "yyyy" };

/** The field's placeholder: its format with `dd`, `mm` and `yyyy`, such as `dd.mm.yyyy` in de-DE. */
export function typedDatePlaceholder(locale: string): string {
  return reading(locale)
    .field.formatToParts(utcDay(2026, 3, 3))
    .map((part) => PLACEHOLDER[part.type] ?? part.value)
    .join("");
}

/**
 * The text a date field should show after a paste, or `null` to leave it.
 *
 * Ark's DatePicker lets only the locale's digits and its date separator into
 * the field, and drops the rest of anything pasted: `2026-04-03` became
 * `20260403`, and `April 3, 2026` became `32026` (#398). Called with the
 * field's text and its `input` event before Ark sees it, this rewrites a date
 * it can read in the field's own format, so nothing is dropped. Typing one
 * character, deleting and composing are left alone, so a date being typed is
 * never rewritten under the caret.
 */
export function pastedDateText(
  text: string,
  event: { data?: string | null; inputType?: string; isComposing?: boolean },
  locale: string,
): string | null {
  if (event.isComposing || event.inputType?.startsWith("delete") || event.data?.length === 1)
    return null;
  const day = readTypedDate(text, locale);
  if (!day) return null;
  const shown = formatTypedDate(day, locale);
  return shown === text ? null : shown;
}

// ── The week ─────────────────────────────────────────────────────────────────
//
// What `@internationalized/date` 3.12 answers, which is what Ark's grid uses:
// `Intl.Locale#getWeekInfo` where the browser has it, and otherwise its own
// table of CLDR's week data by region. Only `getWeekInfo` is asked, not the
// older `weekInfo` getter, because that library does not ask it either, and the
// point is that every library agrees in the same browser.

/** CLDR's first day of the week by region, 0 being Sunday, where it is not Sunday. */
const WEEK_START: Partial<Record<string, number>> = {
  "001": 1,
  AD: 1,
  AE: 6,
  AF: 6,
  AI: 1,
  AL: 1,
  AM: 1,
  AN: 1,
  AR: 1,
  AT: 1,
  AU: 1,
  AX: 1,
  AZ: 1,
  BA: 1,
  BE: 1,
  BG: 1,
  BH: 6,
  BM: 1,
  BN: 1,
  BY: 1,
  CH: 1,
  CL: 1,
  CM: 1,
  CN: 1,
  CR: 1,
  CY: 1,
  CZ: 1,
  DE: 1,
  DJ: 6,
  DK: 1,
  DZ: 6,
  EC: 1,
  EE: 1,
  EG: 6,
  ES: 1,
  FI: 1,
  FJ: 1,
  FO: 1,
  FR: 1,
  GB: 1,
  GE: 1,
  GF: 1,
  GP: 1,
  GR: 1,
  HR: 1,
  HU: 1,
  IE: 1,
  IQ: 6,
  IR: 6,
  IS: 1,
  IT: 1,
  JO: 6,
  KG: 1,
  KW: 6,
  KZ: 1,
  LB: 1,
  LI: 1,
  LK: 1,
  LT: 1,
  LU: 1,
  LV: 1,
  LY: 6,
  MC: 1,
  MD: 1,
  ME: 1,
  MK: 1,
  MN: 1,
  MQ: 1,
  MV: 5,
  MY: 1,
  NL: 1,
  NO: 1,
  NZ: 1,
  OM: 6,
  PL: 1,
  QA: 6,
  RE: 1,
  RO: 1,
  RS: 1,
  RU: 1,
  SD: 6,
  SE: 1,
  SI: 1,
  SK: 1,
  SM: 1,
  SY: 6,
  TJ: 1,
  TM: 1,
  TR: 1,
  UA: 1,
  UY: 1,
  UZ: 1,
  VA: 1,
  VN: 1,
  XK: 1,
};

/** CLDR's weekend by region, its first and last day, where it is not Saturday and Sunday. */
const WEEKEND: Partial<Record<string, readonly [number, number]>> = {
  AF: [4, 5],
  AE: [5, 6],
  BH: [5, 6],
  DZ: [5, 6],
  EG: [5, 6],
  IL: [5, 6],
  IQ: [5, 6],
  IR: [5, 5],
  JO: [5, 6],
  KW: [5, 6],
  LY: [5, 6],
  OM: [5, 6],
  QA: [5, 6],
  SA: [5, 6],
  SD: [5, 6],
  SY: [5, 6],
  YE: [5, 6],
};

const FIRST_WEEKDAY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

const regions = /* @__PURE__ */ new Map<string, string | undefined>();

function regionOf(locale: string): string | undefined {
  if (regions.has(locale)) return regions.get(locale);
  const region =
    typeof Intl.Locale === "function"
      ? new Intl.Locale(locale).maximize().region
      : ((part) => (part === "u" ? undefined : part))(locale.split("-")[1]);
  regions.set(locale, region);
  return region;
}

/** The first day of the locale's week: 0 for Sunday, 1 for Monday, up to 6 for Saturday. */
export function firstDayOfWeek(locale: string): number {
  if (typeof Intl.Locale === "function") {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
    };
    // `getWeekInfo` counts from Monday, 1, to Sunday, 7.
    if ("getWeekInfo" in info && typeof info.getWeekInfo === "function") {
      const week = info.getWeekInfo();
      if (week) return week.firstDay % 7;
    }
  }
  if (locale.includes("-fw-")) {
    const day = FIRST_WEEKDAY.indexOf(locale.split("-fw-")[1]!.split("-")[0]!);
    return day < 0 ? 0 : day;
  }
  if (locale.includes("-ca-iso8601")) return 1;
  const region = regionOf(locale);
  return (region && WEEK_START[region]) || 0;
}

/** Whether `day` falls on the locale's weekend. */
export function isWeekendDay(day: YMD, locale: string): boolean {
  const weekday = utcDay(day.year, day.month, day.day).getUTCDay();
  const [first, last] = WEEKEND[regionOf(locale) ?? ""] ?? [6, 0];
  return weekday === first || weekday === last;
}
