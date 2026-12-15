// @vitest-environment jsdom
/**
 * Linked cursors without Unovis: who drives, who follows, how a value is
 * matched, and that a chart leaves its group cleanly.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChartInteraction } from "../renderer.js";
import { bindSteps } from "./steps.js";
import {
  bindSync,
  joinSyncGroup,
  sameIndexValue,
  stepOfValue,
  syncGroup,
  syncGroupSize,
} from "./sync.js";

/** A plot whose steps read out `values`, logging what it is told to show. */
function chart(values: readonly unknown[], id: string | undefined = "g") {
  const stage = document.body.appendChild(document.createElement("div"));
  stage.className = "chart__stage";
  const plot = stage.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  const surface = stage.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = stage.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const marks = values.map((_, i) => {
    const mark = plot.appendChild(document.createElement("span"));
    mark.dataset.step = String(i);
    return mark;
  });
  const log: string[] = [];
  const interaction: ChartInteraction = {
    count: values.length,
    valueAt: (i) => values[i],
    show(i) {
      log.push(`show ${String(values[i])}`);
      return `step ${i}`;
    },
    stepAt(target) {
      const step = (target as HTMLElement | null)?.dataset?.step;
      return step === undefined ? undefined : Number(step);
    },
    clear() {
      log.push("clear");
    },
  };
  const sync = bindSync(plot, () => interaction, id);
  const steps = bindSteps(plot, () => sync.wrap(interaction));
  made.push(() => {
    steps.destroy();
    sync.destroy();
  });
  return { plot, surface, live, marks, log, sync, steps };
}

const made: Array<() => void> = [];

/** A mouse move, then the frame hover is read in. */
const hover = (mark: Element) => {
  mark.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  vi.advanceTimersToNextFrame();
};
const leave = (plot: Element) => plot.dispatchEvent(new MouseEvent("mouseleave"));
const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
});

afterEach(() => {
  made.splice(0).forEach((destroy) => destroy());
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("bindSync's hover", () => {
  it("reads a move that a mark stops on its way to the plot, as Unovis' tooltip does on a bar", () => {
    const a = chart(["Jan", "Feb", "Mar"]);
    const b = chart(["Jan", "Feb", "Mar"]);
    a.marks[1]!.addEventListener("mousemove", (event) => event.stopPropagation());
    hover(a.marks[1]!);
    expect(b.log).toEqual(["show Feb"]);
  });

  it("passes the move's point to stepAt, for a chart that reads the row from it", () => {
    const a = chart(["Jan", "Feb", "Mar"]);
    chart(["Jan", "Feb", "Mar"]);
    const points: unknown[] = [];
    const own = a.sync.wrap({
      count: 3,
      show: () => "",
      clear() {},
      stepAt: (_t, point) => (points.push(point), undefined),
    })!;
    own.stepAt(null, { clientX: 4, clientY: 5 });
    expect(points).toEqual([{ clientX: 4, clientY: 5 }]);
  });
});

describe("sameIndexValue", () => {
  it("matches dates by their time and anything else as it is", () => {
    expect(sameIndexValue("Mar", "Mar")).toBe(true);
    expect(sameIndexValue("Mar", "Apr")).toBe(false);
    expect(sameIndexValue(3, 3)).toBe(true);
    expect(sameIndexValue(3, "3")).toBe(false);
    expect(sameIndexValue(new Date(2026, 2, 1), new Date(2026, 2, 1))).toBe(true);
    expect(sameIndexValue(new Date(2026, 2, 1), new Date(2026, 3, 1))).toBe(false);
    expect(sameIndexValue(undefined, undefined)).toBe(true);
  });
});

describe("stepOfValue", () => {
  it("finds the step by value, not position, and none for a value it lacks", () => {
    const interaction = {
      count: 3,
      valueAt: (i: number) => ["Feb", "Mar", "Apr"][i],
    } as ChartInteraction;
    expect(stepOfValue(interaction, "Mar")).toBe(1);
    expect(stepOfValue(interaction, "Jan")).toBeUndefined();
    expect(stepOfValue({ count: 3 } as ChartInteraction, "Mar")).toBeUndefined();
  });
});

describe("the registry", () => {
  it("passes a value to every member but the sender, and forgets an empty group", () => {
    const a = { follow: vi.fn() };
    const b = { follow: vi.fn() };
    const leaveA = joinSyncGroup("r", a);
    const leaveB = joinSyncGroup("r", b);
    expect(syncGroupSize("r")).toBe(2);
    syncGroup("r", a, "Mar");
    expect(a.follow).not.toHaveBeenCalled();
    expect(b.follow).toHaveBeenCalledWith("Mar");
    leaveA();
    leaveB();
    expect(syncGroupSize("r")).toBe(0);
    syncGroup("r", a, "Apr");
    expect(b.follow).toHaveBeenCalledTimes(1);
  });
});

describe("bindSync", () => {
  it("shows a hovered value on the other charts by value, and clears them on leave", () => {
    const a = chart(["Jan", "Feb", "Mar"]);
    const b = chart(["Feb", "Mar", "Apr"]);
    hover(a.marks[2]!);
    expect(b.log).toEqual(["show Mar"]);
    // A value the other chart lacks shows nothing there.
    hover(a.marks[0]!);
    expect(b.log).toEqual(["show Mar", "clear"]);
    hover(a.marks[1]!);
    leave(a.plot);
    expect(b.log).toEqual(["show Mar", "clear", "show Feb", "clear"]);
    // The driver itself is only hovered: the group never tells it to show.
    expect(a.log).toEqual([]);
  });

  it("follows a keyboard step without saying it, and leaves the pin to the driver", () => {
    const a = chart(["Jan", "Feb", "Mar"]);
    const b = chart(["Jan", "Feb", "Mar"]);
    press(a.surface, "ArrowRight");
    press(a.surface, "ArrowRight");
    expect(a.live.textContent).toBe("step 1");
    expect(b.log).toEqual(["show Jan", "show Feb"]);
    expect(b.live.textContent).toBe("");
    press(a.surface, "Enter");
    expect(a.plot.hasAttribute("data-pinned")).toBe(true);
    expect(b.plot.hasAttribute("data-pinned")).toBe(false);
    press(a.surface, "Escape");
    expect(b.log.at(-1)).toBe("clear");
  });

  it("keeps a chart's own step over the group's", () => {
    const a = chart(["Jan", "Feb"]);
    const b = chart(["Jan", "Feb"]);
    press(b.surface, "ArrowRight");
    hover(a.marks[1]!);
    expect(b.log).toEqual(["show Jan"]);
  });

  it("hands a follower back to its own pointer", () => {
    const a = chart(["Jan", "Feb"]);
    const b = chart(["Jan", "Feb"]);
    hover(a.marks[0]!);
    leave(a.plot);
    hover(a.marks[1]!);
    hover(b.marks[0]!);
    expect(b.log).toEqual(["show Jan", "clear", "show Feb", "clear"]);
    expect(a.log).toEqual(["show Jan"]);
  });

  it("reads hover after the frame the renderer finds its row in", () => {
    const a = chart(["Jan", "Feb"]);
    const b = chart(["Jan", "Feb"]);
    const move = (mark: Element) =>
      mark.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    move(a.marks[0]!);
    move(a.marks[1]!);
    expect(b.log).toEqual([]);
    vi.advanceTimersToNextFrame();
    expect(b.log).toEqual(["show Feb"]);
  });

  it("leaves its group on destroy and on a new id, clearing what it drove", () => {
    const a = chart(["Jan", "Feb"]);
    const b = chart(["Jan", "Feb"]);
    const c = chart(["Jan", "Feb"], "");
    expect(syncGroupSize("g")).toBe(2);
    hover(a.marks[0]!);
    a.sync.setId("other");
    expect(b.log).toEqual(["show Jan", "clear"]);
    expect(syncGroupSize("g")).toBe(1);
    expect(syncGroupSize("other")).toBe(1);
    hover(a.marks[1]!);
    expect(b.log).toHaveLength(2);
    a.sync.destroy();
    b.sync.destroy();
    expect(syncGroupSize("g")).toBe(0);
    expect(syncGroupSize("other")).toBe(0);
    // A chart with no id is in no group, and hover there sends nothing.
    hover(c.marks[0]!);
    expect(c.log).toEqual([]);
  });

  it("shows the followed value again after the plot redraws", () => {
    const a = chart(["Jan", "Feb"]);
    const b = chart(["Jan", "Feb"]);
    hover(a.marks[1]!);
    b.sync.refresh();
    expect(b.log).toEqual(["show Feb", "show Feb"]);
  });
});

describe("bindSync with zoom", () => {
  it("passes a zoomed chart's range and zoom keys through to the keyboard", () => {
    const plot = document.body.appendChild(document.createElement("div"));
    const zoom = vi.fn(() => true);
    const target: ChartInteraction = {
      count: 3,
      offset: 4,
      show: () => "",
      stepAt: () => undefined,
      clear: () => undefined,
      valueAt: (i) => ["May", "Jun", "Jul"][i],
      zoom,
    };
    const sync = bindSync(plot, () => target, "zoomed");
    const wrapped = sync.wrap(target)!;
    expect(wrapped).not.toBe(target);
    expect(wrapped.offset).toBe(4);
    expect(wrapped.valueAt?.(1)).toBe("Jun");
    expect(wrapped.zoom?.("in", 2)).toBe(true);
    expect(zoom).toHaveBeenCalledWith("in", 2);
    const plain = sync.wrap({ ...target, offset: undefined, zoom: undefined })!;
    expect(plain.zoom).toBeUndefined();
    expect(plain.offset).toBeUndefined();
    sync.destroy();
    plot.remove();
  });
});
