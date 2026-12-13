import { describe, expect, it, vi } from "vitest";
import {
  SERVICE_STATES,
  SERVICE_STATE_ICONS,
  SERVICE_STATE_TONES,
  blockServiceOverallStyles,
  blockServiceStatusStyles,
  blockServiceSwatchStyles,
  moveServiceTickFocus,
  blockServiceTickStyles,
  serviceHasTicks,
  serviceHeadingLevels,
  serviceLegendShown,
  serviceLegendStates,
  serviceTickIndex,
  serviceTickKey,
  serviceTickStop,
  worstServiceState,
} from "./service-status.js";

const tick = (state: (typeof SERVICE_STATES)[number] | "no-data") => ({ state, label: state });

describe("ServiceStatus's recipes", () => {
  it("names the root", () => {
    expect(blockServiceStatusStyles()).toBe("block-service-status");
  });

  it("tints the banner for a tone, success by default", () => {
    expect(blockServiceOverallStyles()).toBe(
      "block-service-status__overall block-service-status__overall--success",
    );
    for (const tone of ["neutral", "info", "success", "caution", "error"] as const) {
      expect(blockServiceOverallStyles({ tone })).toBe(
        `block-service-status__overall block-service-status__overall--${tone}`,
      );
    }
  });

  it("colours a tick and a swatch for every state, and for no data", () => {
    for (const state of [...SERVICE_STATES, "no-data"] as const) {
      expect(blockServiceTickStyles({ state })).toBe(
        `block-service-status__tick block-service-status__tick--${state}`,
      );
      expect(blockServiceSwatchStyles({ state })).toBe(
        `block-service-status__swatch block-service-status__swatch--${state}`,
      );
    }
  });
});

describe("what a state looks like", () => {
  it("gives every state a tone and an icon", () => {
    expect(SERVICE_STATE_TONES).toEqual({
      operational: "success",
      maintenance: "info",
      degraded: "caution",
      "partial-outage": "caution",
      "major-outage": "error",
      "no-data": "neutral",
    });
    expect(Object.keys(SERVICE_STATE_ICONS).sort()).toEqual([...SERVICE_STATES].sort());
  });

  it("never tells two states apart by colour alone", () => {
    const looks = SERVICE_STATES.map(
      (state) => `${SERVICE_STATE_TONES[state]}/${SERVICE_STATE_ICONS[state]}`,
    );
    expect(new Set(looks).size).toBe(SERVICE_STATES.length);
    expect(new Set(Object.values(SERVICE_STATE_ICONS)).size).toBe(SERVICE_STATES.length);
  });
});

describe("worstServiceState", () => {
  it("is operational for none, and when every service is", () => {
    expect(worstServiceState(undefined)).toBe("operational");
    expect(worstServiceState([])).toBe("operational");
    expect(worstServiceState([{ state: "operational" }, { state: "operational" }])).toBe(
      "operational",
    );
  });

  it("ranks a major outage over a partial one, over degraded, over maintenance", () => {
    expect(worstServiceState([{ state: "operational" }, { state: "maintenance" }])).toBe(
      "maintenance",
    );
    expect(worstServiceState([{ state: "degraded" }, { state: "maintenance" }])).toBe("degraded");
    expect(worstServiceState([{ state: "degraded" }, { state: "partial-outage" }])).toBe(
      "partial-outage",
    );
    expect(
      worstServiceState([
        { state: "major-outage" },
        { state: "partial-outage" },
        { state: "operational" },
      ]),
    ).toBe("major-outage");
  });
});

describe("the legend", () => {
  const services = [
    { ticks: [tick("operational"), tick("major-outage"), tick("no-data")] },
    { ticks: [tick("degraded"), tick("operational")] },
    {},
  ];

  it("shows whenever a service has ticks, unless told not to", () => {
    expect(serviceHasTicks(services)).toBe(true);
    expect(serviceHasTicks([{}, { ticks: [] }])).toBe(false);
    expect(serviceHasTicks(undefined)).toBe(false);
    expect(serviceLegendShown(undefined, services)).toBe(true);
    expect(serviceLegendShown(true, services)).toBe(true);
    expect(serviceLegendShown(false, services)).toBe(false);
    expect(serviceLegendShown(true, [{}])).toBe(false);
    expect(serviceLegendShown(undefined, [{}])).toBe(false);
  });

  it("lists the states the ticks have, best first, no data last", () => {
    expect(serviceLegendStates(services)).toEqual([
      "operational",
      "degraded",
      "major-outage",
      "no-data",
    ]);
  });

  it("leaves no data out when the block has no word for it", () => {
    expect(serviceLegendStates(services, false)).toEqual([
      "operational",
      "degraded",
      "major-outage",
    ]);
    expect(serviceLegendStates(undefined)).toEqual([]);
  });
});

describe("serviceHeadingLevels", () => {
  it("steps a group under the section's title and an incident under its group", () => {
    const levels = serviceHeadingLevels(2, true);
    expect(levels.group).toBe(3);
    expect(levels.incident(true)).toBe(4);
    expect(levels.incident(false)).toBe(3);
  });

  it("starts at the section's own level without a title", () => {
    const levels = serviceHeadingLevels(2, false);
    expect(levels.group).toBe(2);
    expect(levels.incident(true)).toBe(3);
    expect(levels.incident(false)).toBe(2);
  });

  it("never goes past 6", () => {
    const levels = serviceHeadingLevels(6, true);
    expect(levels.group).toBe(6);
    expect(levels.incident(true)).toBe(6);
  });
});

describe("a row of ticks", () => {
  it("keys a tick by its position and label", () => {
    expect(serviceTickKey({ label: "3 March" }, 4)).toBe("4:3 March");
  });

  it("has one tab stop: the active tick, or the newest", () => {
    expect(serviceTickStop(90)).toBe(89);
    expect(serviceTickStop(90, null)).toBe(89);
    expect(serviceTickStop(90, 12)).toBe(12);
    expect(serviceTickStop(90, 0)).toBe(0);
    expect(serviceTickStop(90, 90)).toBe(89);
    expect(serviceTickStop(90, -1)).toBe(89);
    expect(serviceTickStop(90, 1.5)).toBe(89);
    expect(serviceTickStop(0)).toBe(-1);
  });

  it("moves along the line with the arrows, and to an end with Home and End", () => {
    expect(serviceTickIndex({ key: "ArrowRight" }, 3, 10)).toBe(4);
    expect(serviceTickIndex({ key: "ArrowLeft" }, 3, 10)).toBe(2);
    expect(serviceTickIndex({ key: "Home" }, 3, 10)).toBe(0);
    expect(serviceTickIndex({ key: "End" }, 3, 10)).toBe(9);
  });

  it("reverses the arrows right to left", () => {
    expect(serviceTickIndex({ key: "ArrowLeft" }, 3, 10, "rtl")).toBe(4);
    expect(serviceTickIndex({ key: "ArrowRight" }, 3, 10, "rtl")).toBe(2);
  });

  it("stops at an end, and ignores other keys and modified ones", () => {
    expect(serviceTickIndex({ key: "ArrowRight" }, 9, 10)).toBeNull();
    expect(serviceTickIndex({ key: "ArrowLeft" }, 0, 10)).toBeNull();
    expect(serviceTickIndex({ key: "Enter" }, 3, 10)).toBeNull();
    expect(serviceTickIndex({ key: "ArrowLeft", altKey: true }, 3, 10)).toBeNull();
    expect(serviceTickIndex({ key: "ArrowRight" }, 0, 0)).toBeNull();
  });

  it("never moves to a tick the row hides", () => {
    // Ninety ticks, the newest thirty shown: 60 is the first.
    expect(serviceTickIndex({ key: "Home" }, 75, 90, "ltr", 60)).toBe(60);
    expect(serviceTickIndex({ key: "ArrowLeft" }, 61, 90, "ltr", 60)).toBe(60);
    expect(serviceTickIndex({ key: "ArrowLeft" }, 60, 90, "ltr", 60)).toBeNull();
    expect(serviceTickIndex({ key: "ArrowRight" }, 60, 90, "ltr", 60)).toBe(61);
    expect(serviceTickIndex({ key: "End" }, 60, 90, "ltr", 60)).toBe(89);
    // A stop that was hidden by a narrower row starts from the first shown.
    expect(serviceTickIndex({ key: "ArrowRight" }, 10, 90, "ltr", 60)).toBe(61);
    expect(serviceTickIndex({ key: "End" }, 3, 4, "ltr", 99)).toBeNull();
  });
});

describe("moveServiceTickFocus", () => {
  const target = (log: string[], name: string) => ({
    focus: () => log.push(`focus ${name}`),
    blur: () => log.push(`blur ${name}`),
  });

  it("leaves the tick it is on now, and arrives at the next a task later", () => {
    vi.useFakeTimers();
    const log: string[] = [];
    moveServiceTickFocus(target(log, "a"), target(log, "b"));
    expect(log).toEqual(["blur a"]);
    vi.runAllTimers();
    expect(log).toEqual(["blur a", "focus b"]);
    vi.useRealTimers();
  });

  it("arrives with nothing to leave, and never arrives once cancelled", () => {
    vi.useFakeTimers();
    const log: string[] = [];
    moveServiceTickFocus(null, target(log, "b"));
    vi.runAllTimers();
    expect(log).toEqual(["focus b"]);
    const cancel = moveServiceTickFocus(target(log, "b"), target(log, "c"));
    cancel();
    vi.runAllTimers();
    expect(log).toEqual(["focus b", "blur b"]);
    vi.useRealTimers();
  });
});
