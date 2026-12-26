import {
  addDays,
  addMonths,
  clampYMD,
  compareYMD,
  dateToYMD,
  isWithin,
  startOfMonth,
  type YMD,
} from "@ui-organized/core";

/**
 * Add whole months, keeping the day of the month.
 *
 * Deliberately *not* `addMonths` from `@ui-organized/core`, whose contract is
 * "land on the first" — that is what the hand-written `Calendar` uses and why
 * its PageUp/PageDown lose the day. Ark's DatePicker is a different machine with
 * a different answer: `@internationalized/date` keeps the day and clamps it into
 * the target month, so paging forward from the 15th shows the 15th and paging
 * from the 31st of March shows the 30th of April.
 */
export function shiftMonths(day: YMD, delta: number): YMD {
  const target = new Date(day.year, day.month + delta, 1);
  const year = target.getFullYear();
  const month = target.getMonth();
  // Day 0 of the next month is the last day of this one.
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { year, month, day: Math.min(day.day, lastDay) };
}

/**
 * The weeks a month's grid actually needs, padded to whole weeks at both ends.
 *
 * Between four and six rows, never a fixed six. That is the one structural place
 * this grid differs from the hand-written `Calendar`, whose `monthGrid` always
 * returns 42 cells: zag renders `ceil((lead + days) / 7)` rows, so April 2024 —
 * which starts on a Monday and has thirty days — is five rows ending on May 4th,
 * and a sixth row of May would be six cells the reference library does not have.
 */
export function datePickerWeeks(view: YMD, weekStartsOn = 0): YMD[][] {
  const first = new Date(view.year, view.month, 1);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const rows = Math.ceil((lead + daysInMonth) / 7);

  const weeks: YMD[][] = [];
  for (let row = 0; row < rows; row++) {
    const week: YMD[] = [];
    for (let column = 0; column < 7; column++) {
      week.push(dateToYMD(new Date(view.year, view.month, 1 - lead + row * 7 + column)));
    }
    weeks.push(week);
  }
  return weeks;
}

// ── The visible range ───────────────────────────────────────────────────────
//
// With `numOfMonths`, the months on show are a range of their own, apart from
// the focused day: zag keeps a `startValue`, the first of the first month, and
// shows `months` months from it. What follows is zag 1.49.2's arithmetic for
// that range, from `@zag-js/date-utils` (`align.ts`, `constrain.ts`,
// `pagination.ts`), for a duration of whole months, which is all a day view
// pages by. It decides which months a key press or a page lands on, and the
// other three libraries run the original, so it is ported rule for rule rather
// than reinvented: a different month on screen is a different grid.

/** The months on show and the focused day, as zag's machine holds them. */
export interface VisiblePage {
  /** The first of the first month on show. */
  start: YMD;
  focused: YMD;
}

const earlier = (a: YMD, b: YMD) => (compareYMD(a, b) <= 0 ? a : b);
const later = (a: YMD, b: YMD) => (compareYMD(a, b) >= 0 ? a : b);

/** The last day on show: zag's `getEndDate`, the day before `months` on. */
export function visibleEnd(start: YMD, months: number): YMD {
  return addDays(addMonths(start, months), -1);
}

/**
 * zag's `constrainStart`: keep a page that `date` sits on from starting before
 * the month holding `min`, or so late that the month holding `max` is not its
 * last. Each bound applies only while `date` itself is on its side of it.
 */
export function constrainStart(
  date: YMD,
  aligned: YMD,
  months: number,
  min: YMD | null,
  max: YMD | null,
): YMD {
  let out = aligned;
  if (min && compareYMD(date, min) >= 0) out = later(out, startOfMonth(min));
  if (max && compareYMD(date, max) <= 0) out = earlier(out, addMonths(max, -(months - 1)));
  return out;
}

/** zag's `alignStart`: the page with `date`'s month first. */
export function alignStart(date: YMD, months: number, min: YMD | null, max: YMD | null): YMD {
  return constrainStart(date, startOfMonth(date), months, min, max);
}

/** zag's `alignEnd`: the page with `date`'s month last. */
export function alignEnd(date: YMD, months: number, min: YMD | null, max: YMD | null): YMD {
  return constrainStart(date, addMonths(date, -(months - 1)), months, min, max);
}

/**
 * zag's `getAdjustedDateFn`: focus `focused`, moving the page only when it
 * falls off it. Off the front, the page ends on its month; off the back, the
 * page starts on it. A day outside `min`/`max` is clamped, and the page stays.
 */
export function adjustPage(
  focused: YMD,
  start: YMD,
  months: number,
  min: YMD | null,
  max: YMD | null,
): VisiblePage {
  const clamped = clampYMD(focused, min, max);
  if (!isWithin(focused, min, max)) return { start, focused: clamped };
  if (compareYMD(focused, start) < 0) {
    return { start: alignEnd(focused, months, min, max), focused: clamped };
  }
  if (compareYMD(focused, visibleEnd(start, months)) > 0) {
    return { start: alignStart(focused, months, min, max), focused: clamped };
  }
  return { start, focused: clamped };
}

/**
 * zag's `getNextPage` (`delta` 1) and `getPreviousPage` (-1), what the next and
 * previous buttons do: page by the whole visible range, and focus the same day
 * that many months on.
 */
export function turnPage(
  page: VisiblePage,
  delta: 1 | -1,
  months: number,
  min: YMD | null,
  max: YMD | null,
): VisiblePage {
  const start = startOfMonth(
    constrainStart(page.focused, addMonths(page.start, delta * months), months, min, max),
  );
  return adjustPage(shiftMonths(page.focused, delta * months), start, months, min, max);
}

/**
 * zag's `setStartValue`, run whenever focus moves: a focused day that is not on
 * the page brings the page to it, its month first.
 */
export function followFocus(page: VisiblePage, months: number): VisiblePage {
  const { start, focused } = page;
  const off = compareYMD(focused, start) < 0 || compareYMD(focused, visibleEnd(start, months)) > 0;
  return off ? { start: startOfMonth(focused), focused } : page;
}
