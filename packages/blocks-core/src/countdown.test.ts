import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COUNTDOWN_PARTS,
  countdownRemaining,
  countdownState,
  countdownTimerClass,
  startCountdown,
  type BlockCountdownPart,
  type CountdownState,
} from "./countdown.js";
import * as core from "./index.js";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe("countdownRemaining", () => {
  const now = Date.UTC(2026, 11, 12, 12, 0, 0);

  it("counts down to milliseconds since the epoch", () => {
    expect(countdownRemaining(now + 90_000, now)).toBe(90_000);
  });

  it("reads an ISO 8601 date-time", () => {
    expect(countdownRemaining("2026-12-13T12:00:00Z", now)).toBe(86_400_000);
    expect(countdownRemaining("2026-12-12T13:30:00+01:00", now)).toBe(30 * 60_000);
  });

  it("never goes below none once the end has passed", () => {
    expect(countdownRemaining(now - 1, now)).toBe(0);
    expect(countdownRemaining(now, now)).toBe(0);
    expect(countdownRemaining("2020-01-01T00:00:00Z", now)).toBe(0);
  });

  it("drops a fraction of a millisecond", () => {
    expect(countdownRemaining(now + 1500.75, now)).toBe(1500);
  });

  it("treats a date it can't read as ended", () => {
    expect(countdownRemaining("next Tuesday", now)).toBe(0);
    expect(countdownRemaining(Number.NaN, now)).toBe(0);
    expect(countdownRemaining(now + 1000, Number.NaN)).toBe(0);
  });
});

describe("COUNTDOWN_PARTS", () => {
  it("shows days, hours, minutes and seconds", () => {
    expect(COUNTDOWN_PARTS).toEqual(["days", "hours", "minutes", "seconds"]);
  });
});

describe("countdownTimerClass", () => {
  it("is the library Timer's root class at a size and look", () => {
    expect(countdownTimerClass()).toBe("timer timer--md timer--default");
    expect(countdownTimerClass("sm")).toBe("timer timer--sm timer--default");
    expect(countdownTimerClass("lg", "boxed")).toBe("timer timer--lg timer--boxed");
  });
});

// ── countdownState ──────────────────────────────────────────────────────────

/** The text of each unit, in order. */
const texts = (state: CountdownState) => state.units.map((unit) => unit.text);

/**
 * What @zag-js/timer 1.49.2 shows for `ms` (its `msToTime` and `formatTime`,
 * and the Timer's default `areaLabel`), transcribed: the reference the blocks'
 * countdown matched before it drew its own.
 */
function zagShows(ms: number, parts: readonly BlockCountdownPart[]) {
  const time = Math.max(0, ms);
  const values = {
    days: Math.floor(time / 864e5),
    hours: Math.floor(time / 36e5) % 24,
    minutes: Math.floor(time / 6e4) % 60,
    seconds: Math.floor(time / 1e3) % 60,
  };
  const pad = (n: number) => n.toString().padStart(2, "0");
  return {
    units: parts.map((type) => ({ type, value: values[type], text: pad(values[type]) })),
    label: `${values.days} days ${pad(values.hours)}:${pad(values.minutes)}:${pad(values.seconds)}`,
  };
}

describe("countdownState", () => {
  it("shows every unit at two digits, with Timer's accessible name", () => {
    const state = countdownState(2 * DAY + 4 * HOUR + 5 * MINUTE + 6 * SECOND);
    expect(texts(state)).toEqual(["02", "04", "05", "06"]);
    expect(state.units.map((unit) => unit.type)).toEqual(["days", "hours", "minutes", "seconds"]);
    expect(state.units.map((unit) => unit.value)).toEqual([2, 4, 5, 6]);
    expect(state.label).toBe("2 days 04:05:06");
    expect(state.ended).toBe(false);
  });

  it("is zeros, and ended, with nothing left: the placeholder", () => {
    const state = countdownState(0, ["hours", "minutes"]);
    expect(texts(state)).toEqual(["00", "00"]);
    expect(state.label).toBe("0 days 00:00:00");
    expect(state.ended).toBe(true);
    expect(state.remaining).toBe(0);
  });

  it("rounds up to whole seconds: 5 at the start of five, 1 through the last", () => {
    const seconds = (ms: number) => countdownState(ms, ["seconds"]).units[0]!.text;
    expect(seconds(5000)).toBe("05");
    expect(seconds(4001)).toBe("05");
    expect(seconds(4000)).toBe("04");
    expect(seconds(999)).toBe("01");
    expect(seconds(1)).toBe("01");
    expect(countdownState(1).ended).toBe(false);
  });

  it("carries across units as it rounds up", () => {
    const at = (ms: number) => texts(countdownState(ms));
    expect(at(MINUTE)).toEqual(["00", "00", "01", "00"]);
    expect(at(MINUTE - 999)).toEqual(["00", "00", "01", "00"]);
    expect(at(MINUTE - 1000)).toEqual(["00", "00", "00", "59"]);
    expect(at(HOUR - 1)).toEqual(["00", "01", "00", "00"]);
    expect(at(HOUR - 1000)).toEqual(["00", "00", "59", "59"]);
    expect(at(DAY - 1)).toEqual(["01", "00", "00", "00"]);
    expect(at(DAY - 1000)).toEqual(["00", "23", "59", "59"]);
  });

  it("gives each unit its own share whether or not a larger one is shown, as Timer does", () => {
    // Hours wrap at 24 with no days to carry into.
    expect(texts(countdownState(DAY + 2 * HOUR + 5 * MINUTE, ["hours", "minutes"]))).toEqual([
      "02",
      "05",
    ]);
    expect(texts(countdownState(3 * HOUR, ["minutes", "seconds"]))).toEqual(["00", "00"]);
  });

  it("pads days to two digits and no further", () => {
    expect(texts(countdownState(5 * DAY, ["days"]))).toEqual(["05"]);
    expect(texts(countdownState(123 * DAY, ["days"]))).toEqual(["123"]);
  });

  it("shows what Timer showed at every whole second, across every unit boundary", () => {
    const boundaries = [SECOND, MINUTE, HOUR, DAY, 10 * DAY, 100 * DAY];
    const parts: BlockCountdownPart[][] = [
      [...COUNTDOWN_PARTS],
      ["hours", "minutes"],
      ["minutes", "seconds"],
      ["days"],
    ];
    for (const boundary of boundaries) {
      for (let offset = -3 * SECOND; offset <= 3 * SECOND; offset += SECOND) {
        const ms = boundary + offset;
        for (const shown of parts) {
          const { units, label } = countdownState(ms, shown);
          expect({ units, label }, `${ms} ms, ${shown.join()}`).toEqual(zagShows(ms, shown));
        }
      }
    }
  });

  it("reads a time it can't use as none left", () => {
    expect(countdownState(Number.NaN).ended).toBe(true);
    expect(countdownState(-5000).remaining).toBe(0);
  });
});

// ── startCountdown ──────────────────────────────────────────────────────────

const T0 = Date.UTC(2030, 0, 1);

/** A clock started on fake timers, with every tick and completion recorded. */
function run(to: string | number, parts?: BlockCountdownPart[]) {
  const ticks: CountdownState[] = [];
  const completed: number[] = [];
  const stop = startCountdown({
    to,
    parts,
    onTick: (state) => ticks.push(state),
    onComplete: () => completed.push(Date.now()),
  });
  const last = () => ticks.at(-1)!;
  /** The seconds the last tick showed. */
  const seconds = () => last().units.find((unit) => unit.type === "seconds")?.text;
  return { ticks, completed, stop, last, seconds };
}

describe("startCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: T0 });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the time left at once, then each second", () => {
    const clock = run(T0 + 3 * SECOND);
    expect(clock.ticks).toHaveLength(1);
    expect(clock.seconds()).toBe("03");
    vi.advanceTimersByTime(999);
    expect(clock.seconds()).toBe("03");
    vi.advanceTimersByTime(1);
    expect(clock.seconds()).toBe("02");
    vi.advanceTimersByTime(SECOND);
    expect(clock.seconds()).toBe("01");
    expect(clock.ticks).toHaveLength(3);
    clock.stop();
  });

  it("completes at `to`, not a second after, and never shows zero first", () => {
    const clock = run(T0 + 5 * SECOND);
    vi.advanceTimersByTime(5 * SECOND - 1);
    expect(clock.completed).toEqual([]);
    expect(clock.seconds()).toBe("01");
    expect(clock.ticks.every((state) => !state.ended)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(clock.completed).toEqual([T0 + 5 * SECOND]);
    // The last tick, with nothing left, comes straight before the completion.
    expect(clock.last().ended).toBe(true);
    expect(clock.ticks.map((state) => state.units[3]!.text)).toEqual([
      "05",
      "04",
      "03",
      "02",
      "01",
      "00",
    ]);
    // Once.
    vi.advanceTimersByTime(10 * SECOND);
    expect(clock.completed).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ticks on the whole seconds of the time left when it starts between them", () => {
    const clock = run(T0 + 4500);
    expect(clock.seconds()).toBe("05");
    vi.advanceTimersByTime(499);
    expect(clock.seconds()).toBe("05");
    vi.advanceTimersByTime(1);
    expect(clock.seconds()).toBe("04");
    vi.advanceTimersByTime(4 * SECOND);
    expect(clock.completed).toEqual([T0 + 4500]);
  });

  it("reads an ISO 8601 `to`", () => {
    const clock = run(new Date(T0 + 2 * HOUR).toISOString(), ["hours", "minutes"]);
    expect(clock.last().units.map((unit) => unit.text)).toEqual(["02", "00"]);
    clock.stop();
  });

  it("ended on arrival: says so, and completes, before it returns, with nothing pending", () => {
    for (const to of [T0 - SECOND, T0, "2001-01-01T00:00:00Z", "whenever"]) {
      const clock = run(to);
      expect(clock.ticks, String(to)).toHaveLength(1);
      expect(clock.last().ended).toBe(true);
      expect(clock.completed).toEqual([T0]);
      expect(vi.getTimerCount()).toBe(0);
      clock.stop();
    }
  });

  it("runs at one second a second after it ends and is given a later end, twice", () => {
    let clock = run(T0 + 2 * SECOND);
    vi.advanceTimersByTime(2 * SECOND);
    expect(clock.completed).toEqual([T0 + 2 * SECOND]);
    clock.stop();

    for (const extension of [5 * SECOND, 7 * SECOND]) {
      const from = Date.now();
      clock = run(from + extension);
      const shown = [clock.seconds()];
      for (let elapsed = SECOND; elapsed < extension; elapsed += SECOND) {
        vi.advanceTimersByTime(SECOND);
        shown.push(clock.seconds());
        // One clock, one timeout.
        expect(vi.getTimerCount()).toBe(1);
      }
      const whole = extension / SECOND;
      expect(shown).toEqual(
        Array.from({ length: whole }, (_, i) => String(whole - i).padStart(2, "0")),
      );
      vi.advanceTimersByTime(SECOND);
      expect(clock.completed).toEqual([from + extension]);
      clock.stop();
    }
  });

  it("corrects a jump in the date on its next tick, as after a sleep", () => {
    const clock = run(T0 + 10 * MINUTE, ["minutes", "seconds"]);
    expect(clock.last().units.map((unit) => unit.text)).toEqual(["10", "00"]);
    // Asleep for three minutes: the date moves on, the timers don't.
    vi.setSystemTime(T0 + 3 * MINUTE);
    vi.advanceTimersByTime(SECOND);
    expect(clock.last().units.map((unit) => unit.text)).toEqual(["06", "59"]);
    clock.stop();
  });

  it("corrects it at once when the page is shown again", () => {
    const page = new EventTarget();
    const win = new EventTarget();
    vi.stubGlobal("document", page);
    vi.stubGlobal("addEventListener", win.addEventListener.bind(win));
    vi.stubGlobal("removeEventListener", win.removeEventListener.bind(win));

    const clock = run(T0 + 10 * MINUTE, ["minutes", "seconds"]);
    vi.setSystemTime(T0 + 3 * MINUTE + 250);
    page.dispatchEvent(new Event("visibilitychange"));
    expect(clock.last().units.map((unit) => unit.text)).toEqual(["07", "00"]);
    // Its next tick is the next whole second from there.
    vi.advanceTimersByTime(749);
    expect(clock.seconds()).toBe("00");
    vi.advanceTimersByTime(1);
    expect(clock.seconds()).toBe("59");

    vi.setSystemTime(T0 + 5 * MINUTE + 1);
    win.dispatchEvent(new Event("pageshow"));
    expect(clock.last().units.map((unit) => unit.text)).toEqual(["05", "00"]);
    expect(vi.getTimerCount()).toBe(1);

    // Woken after the end: it completes there and then.
    vi.setSystemTime(T0 + HOUR);
    page.dispatchEvent(new Event("visibilitychange"));
    expect(clock.completed).toEqual([T0 + HOUR]);
    expect(vi.getTimerCount()).toBe(0);
    page.dispatchEvent(new Event("visibilitychange"));
    expect(clock.completed).toHaveLength(1);
  });

  it("calls nothing for an event in the same second", () => {
    const page = new EventTarget();
    vi.stubGlobal("document", page);
    const clock = run(T0 + 10 * SECOND);
    vi.advanceTimersByTime(300);
    page.dispatchEvent(new Event("visibilitychange"));
    expect(clock.ticks).toHaveLength(1);
    clock.stop();
  });

  it("waits out a timeout that fires before the second turns", () => {
    const clock = run(T0 + 3 * SECOND);
    // The date runs a little behind the timers.
    vi.setSystemTime(T0 - 3);
    vi.advanceTimersByTime(SECOND);
    expect(clock.ticks).toHaveLength(1);
    vi.advanceTimersByTime(3);
    expect(clock.seconds()).toBe("02");
    clock.stop();
  });

  it("stops: no timeout pending, no listener left, nothing called after", () => {
    const page = new EventTarget();
    const win = new EventTarget();
    vi.stubGlobal("document", page);
    vi.stubGlobal("addEventListener", win.addEventListener.bind(win));
    vi.stubGlobal("removeEventListener", win.removeEventListener.bind(win));

    const clock = run(T0 + 5 * SECOND);
    expect(vi.getTimerCount()).toBe(1);
    clock.stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.setSystemTime(T0 + HOUR);
    page.dispatchEvent(new Event("visibilitychange"));
    win.dispatchEvent(new Event("pageshow"));
    vi.advanceTimersByTime(10 * SECOND);
    expect(clock.ticks).toHaveLength(1);
    expect(clock.completed).toEqual([]);
    clock.stop();
  });

  it("can be stopped from its own tick", () => {
    const ticks: CountdownState[] = [];
    const stop: () => void = startCountdown({
      to: T0 + 5 * SECOND,
      onTick: (state) => {
        ticks.push(state);
        if (ticks.length === 2) stop();
      },
    });
    vi.advanceTimersByTime(10 * SECOND);
    expect(ticks).toHaveLength(2);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("runs where there is no page, as on a server", () => {
    // No `document` and no `addEventListener` here: Node's globals.
    expect((globalThis as { document?: unknown }).document).toBeUndefined();
    const clock = run(T0 + 2 * SECOND);
    vi.advanceTimersByTime(2 * SECOND);
    expect(clock.completed).toEqual([T0 + 2 * SECOND]);
  });
});

describe("the package", () => {
  it("exports the countdown", () => {
    expect(core.countdownRemaining).toBe(countdownRemaining);
    expect(core.COUNTDOWN_PARTS).toBe(COUNTDOWN_PARTS);
    expect(core.countdownState).toBe(countdownState);
    expect(core.startCountdown).toBe(startCountdown);
    expect(core.countdownTimerClass).toBe(countdownTimerClass);
  });
});
