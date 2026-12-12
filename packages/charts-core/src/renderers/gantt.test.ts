// @vitest-environment jsdom
/**
 * The Gantt chart, in jsdom: a bar per task in its own row, coloured by its
 * group, a task with no bar keeping its row, the time axis ticked on whole
 * days, references on it, and the keyboard's steps through the tasks.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each bar's place is read off its attributes. Which task the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Timeline } from "@unovis/ts/components/timeline";
import { Plotline } from "@unovis/ts/components/plotline";

import { barThickness, GANTT_BAR_CLASS } from "../custom/gantt-bars.js";
import { mountChart } from "../mount.js";
import { chartColorVar } from "../series.js";
import { installChartTestDom } from "../testing.js";
import { ganttLayout, ganttRenderer, type GanttChartSpec } from "./gantt.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

const day = (d: number) => new Date(2026, 2, d).getTime();

/** A release plan in March 2026, in epoch ms as the parity cases hold it. */
const PLAN = [
  { task: "Research", start: day(2), end: day(6), team: "Design" },
  { task: "Wireframes", start: day(5), end: day(12), team: "Design" },
  { task: "Build", start: day(9), end: day(23), team: "Engineering" },
  { task: "Beta", start: day(23), end: day(23), team: "Engineering" },
  { task: "Launch notes", start: null, end: day(27), team: "Marketing" },
];

const GANTT: GanttChartSpec = {
  kind: "gantt",
  data: PLAN,
  index: "task",
  start: "start",
  end: "end",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it, with a plot box `width` px wide. */
function stage(width = 480) {
  const root = document.body.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const box = root.appendChild(document.createElement("div"));
  box.className = "chart__plot";
  Object.defineProperty(box, "clientWidth", { configurable: true, value: width });
  const surface = root.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = root.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const press = (key: string) =>
    surface.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  return { box, live, press };
}

const S = Timeline.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const bars = (el: HTMLElement) =>
  [...el.querySelectorAll<SVGGElement>(`.${GANTT_BAR_CLASS}`)].map((g) => {
    const rect = g.querySelector(`.${S.line}`)!;
    const [, x, y] = /translate\(([-\d.e]+),\s*([-\d.e]+)\)/.exec(g.getAttribute("transform")!)!;
    return {
      x: Number(x),
      y: Number(y),
      width: num(rect, "width"),
      height: num(rect, "height"),
      rx: num(rect, "rx"),
      fill: (rect as SVGElement).style.fill,
      key: g.getAttribute("unovis-series-key"),
      hidden: g.style.display === "none",
    };
  });

describe("ganttLayout", () => {
  it("reads each task's ends as times, and spans the axis over every bar", () => {
    const layout = ganttLayout({
      ...GANTT,
      data: [
        { task: "A", start: new Date(2026, 2, 2), end: "2026-03-06" },
        { task: "B", start: day(4), end: day(9) },
      ],
    });
    expect(layout.tasks.map((t) => [t.start, t.end])).toEqual([
      [day(2), day(6)],
      [day(4), day(9)],
    ]);
    expect(layout.domain).toEqual([day(2), day(9)]);
    expect(layout.date(day(2))).toBe("Mar 2, 2026");
    expect(layout.duration(layout.tasks[1]!)).toBe("5 days");
  });

  it("keeps a task with no bar, and draws none for a missing end or one before its start", () => {
    const layout = ganttLayout({
      ...GANTT,
      data: [...PLAN, { task: "Backwards", start: day(10), end: day(8) }],
    });
    expect(layout.tasks).toHaveLength(6);
    expect(layout.tasks.map((t) => t.drawn)).toEqual([true, true, true, true, false, false]);
    expect(layout.steps.map((t) => t.name)).toEqual(["Research", "Wireframes", "Build", "Beta"]);
    expect(layout.date(layout.tasks[4]!.start)).toBe("–");
    expect(layout.duration(layout.tasks[4]!)).toBe("–");
    expect(layout.duration(layout.tasks[3]!)).toBe("0 days");
  });

  it("writes the hour when a time is not a midnight", () => {
    const layout = ganttLayout({
      ...GANTT,
      data: [{ task: "Deploy", start: new Date(2026, 2, 3, 9), end: new Date(2026, 2, 3, 15) }],
    });
    expect(layout.date(layout.tasks[0]!.start)).toBe("Mar 3, 2026, 9:00 AM");
    expect(layout.duration(layout.tasks[0]!)).toBe("6 hours");
  });

  it("colours tasks by group, and spans the axis over a hidden group's bars too", () => {
    const layout = ganttLayout({ ...GANTT, group: "team", hidden: ["Engineering"] });
    expect(layout.groups.map((g) => g.key)).toEqual(["Design", "Engineering", "Marketing"]);
    expect(layout.tasks.map((t) => t.series.colorVar)).toEqual([
      chartColorVar(1),
      chartColorVar(1),
      chartColorVar(2),
      chartColorVar(2),
      chartColorVar(3),
    ]);
    expect(layout.steps.map((t) => t.name)).toEqual(["Research", "Wireframes"]);
    expect(layout.domain).toEqual([day(2), day(23)]);
  });

  it("places references on the time axis, and gives a lone milestone a day either side", () => {
    const layout = ganttLayout({
      ...GANTT,
      data: [{ task: "Launch", start: day(10), end: day(10) }],
      references: [
        { label: "Today", value: "2026-03-08" },
        { label: "Freeze", from: day(12), to: day(11) },
        { label: "Nowhere", value: "not a date" },
      ],
    });
    expect(layout.placed).toEqual([
      { key: "0", label: "Today", axis: "index", kind: "line", at: day(8) },
      { key: "1", label: "Freeze", axis: "index", kind: "band", from: day(11), to: day(12) },
    ]);
    expect(layout.domain).toEqual([day(8), day(12)]);
    const alone = ganttLayout({
      ...GANTT,
      data: [{ task: "Launch", start: day(10), end: day(10) }],
    });
    expect(alone.domain).toEqual([day(10) - 86_400_000, day(10) + 86_400_000]);
  });
});

describe("gantt", () => {
  it("draws a bar per task in its own row, from its start to its end", async () => {
    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    const { box } = stage();
    const chart = mountChart(box, GANTT, ganttRenderer);
    await settle();
    const drawn = bars(box);
    expect(drawn).toHaveLength(5);
    // Rows read down in the data's order.
    expect(drawn.map((b) => b.y)).toEqual([...drawn.map((b) => b.y)].sort((a, b) => a - b));
    expect(drawn[1]!.y).toBeGreaterThan(drawn[0]!.y);
    // Later starts sit further right; a longer task is a longer bar.
    expect(drawn[1]!.x).toBeGreaterThan(drawn[0]!.x);
    expect(drawn[2]!.width).toBeGreaterThan(drawn[0]!.width);
    // A bar is as thick as its row allows, up to the cap, and its corners are the theme's.
    expect(drawn[0]!.height).toBeLessThanOrEqual(24);
    expect(drawn[0]!.rx).toBeLessThanOrEqual(drawn[0]!.height / 2);
    // Without a group, every bar takes the first slot.
    expect(new Set(drawn.map((b) => b.fill))).toEqual(new Set([chartColorVar(1)]));
    // The task with no start keeps its row, with its bar hidden.
    expect(drawn.map((b) => b.hidden)).toEqual([false, false, false, false, true]);
    // A milestone is a square on its date.
    expect(drawn[3]!.width).toBe(drawn[3]!.height);
    // Unovis' row backgrounds and scrollbar are not drawn.
    expect(box.querySelector<SVGGElement>(`.${S.rows}`)!.style.display).toBe("none");
    expect(box.querySelector<SVGGElement>(`.${S.scrollbar}`)!.style.display).toBe("none");
    // Nothing scrolls, so nothing is clipped: a milestone on the last day is a whole square.
    expect(box.querySelector<SVGGElement>(`.${S.lines}`)!.style.clipPath).toBe("");
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    chart.destroy();
  });

  it("stays quiet in a plot with no width yet", async () => {
    const warn = vi.spyOn(console, "warn");
    const { box } = stage(0);
    const chart = mountChart(box, GANTT, ganttRenderer);
    await settle();
    expect(bars(box).every((b) => b.width >= 0)).toBe(true);
    expect(warn).not.toHaveBeenCalled();
    chart.destroy();
  });

  it("names each task down the y axis, and ticks time on whole days", async () => {
    const { box } = stage();
    const chart = mountChart(box, GANTT, ganttRenderer);
    await settle();
    const texts = [...box.querySelectorAll("text")].map((t) => t.textContent);
    for (const name of ["Research", "Wireframes", "Build", "Beta", "Launch notes"]) {
      expect(texts).toContain(name);
    }
    expect(texts).toContain("Mar 9");
    expect(texts).toContain("Mar 23");
    chart.destroy();
  });

  it("colours bars by group and keys each one by it, for the legend", async () => {
    const { box } = stage();
    const chart = ganttRenderer.create(box, { ...GANTT, group: "team" });
    await settle();
    const drawn = bars(box);
    expect(drawn.map((b) => b.fill)).toEqual([
      chartColorVar(1),
      chartColorVar(1),
      chartColorVar(2),
      chartColorVar(2),
      chartColorVar(3),
    ]);
    expect(drawn.map((b) => b.key)).toEqual([
      "key:Design",
      "key:Design",
      "key:Engineering",
      "key:Engineering",
      "key:Marketing",
    ]);
    chart.highlight!("Engineering");
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(3);
    chart.highlight!(null);
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });

  it("hides a hidden group's bars and keeps their rows", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...GANTT, group: "team", hidden: ["Design"] }, ganttRenderer);
    await settle();
    const drawn = bars(box);
    expect(drawn).toHaveLength(5);
    expect(drawn.map((b) => b.hidden)).toEqual([true, true, false, false, true]);
    chart.destroy();
  });

  it("steps through the drawn tasks from the keyboard, picks out each bar, and says it", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...GANTT, group: "team", groupLabel: "Team" }, ganttRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe(
      "Research. Team: Design, Start: Mar 2, 2026, End: Mar 6, 2026, Duration: 4 days",
    );
    const active = box.querySelectorAll(".chart__mark--active");
    expect(active).toHaveLength(1);
    expect(active[0]!.classList.contains(GANTT_BAR_CLASS)).toBe(true);
    press("End");
    // The last step is the last task with a bar: Launch notes has no start.
    expect(live.textContent).toBe(
      "Beta. Team: Engineering, Start: Mar 23, 2026, End: Mar 23, 2026, Duration: 0 days",
    );
    press("Escape");
    expect(box.querySelectorAll(".chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("draws references as lines and bands across time, and makes them a new structure", async () => {
    const { box } = stage();
    const spec: GanttChartSpec = {
      ...GANTT,
      references: [
        { label: "Today", value: day(12) },
        { label: "Freeze", from: day(19), to: day(23) },
      ],
    };
    const chart = mountChart(box, spec, ganttRenderer);
    await settle();
    const texts = [...box.querySelectorAll("text")].map((t) => t.textContent);
    expect(texts).toContain("Today");
    expect(texts).toContain("Freeze");
    expect(ganttRenderer.structureOf(spec)).toBe("gantt:refslb");
    expect(ganttRenderer.structureOf(GANTT)).toBe("gantt");
    expect(Plotline).toBeDefined();
    chart.destroy();
  });

  it("redraws in place when the data changes", async () => {
    const { box } = stage();
    const chart = mountChart(box, GANTT, ganttRenderer);
    await settle();
    chart.update({ ...GANTT, data: PLAN.slice(0, 3) });
    await settle();
    expect(bars(box)).toHaveLength(3);
    chart.destroy();
  });

  it("has no steps without readouts", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...GANTT, tooltip: false }, ganttRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("");
    chart.destroy();
  });
});

describe("barThickness", () => {
  it("takes most of a row, up to the cap", () => {
    expect(barThickness(20, 24)).toBe(12);
    expect(barThickness(100, 24)).toBe(24);
    expect(barThickness(1, 24)).toBe(2);
  });
});
