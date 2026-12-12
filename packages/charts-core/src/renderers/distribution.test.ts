// @vitest-environment jsdom
/**
 * The distribution chart, in jsdom: a box plot, a violin, a ridge or a swarm
 * per group, every number drawn the one the table gives, and the keyboard's
 * steps through the groups.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each mark's place is read off its attributes. Which group or dot the
 * pointer reads needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { DistributionMarks } from "../custom/distribution.js";
import { mountChart } from "../mount.js";
import { boxSummary } from "../stats/quantile.js";
import { installChartTestDom } from "../testing.js";
import {
  distributionDomain,
  distributionGroups,
  distributionRenderer,
  ridgelineHeight,
  type DistributionChartSpec,
} from "./distribution.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const MON = [12, 14, 15, 15, 16, 18, 19, 21, 22, 48];
const TUE = [8, 9, 11, 12, 12, 13, 15, 16];
const WED = [20, 22, 25, 27, 30, 31, 33, 35, 38];

/** Minutes a support ticket waited, by weekday: Monday has one long wait. */
const WAITS = [
  ...MON.map((minutes) => ({ day: "Mon", minutes })),
  ...TUE.map((minutes) => ({ day: "Tue", minutes })),
  ...WED.map((minutes) => ({ day: "Wed", minutes })),
];

const SPEC: DistributionChartSpec = {
  kind: "distribution",
  data: WAITS,
  index: "day",
  value: "minutes",
  valueLabel: "Minutes",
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

const S = DistributionMarks.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const groupsOf = (el: HTMLElement) => [...el.querySelectorAll(`.${S.group}`)];

/** The value axis' px for a value, from two drawn marks whose values are known. */
function valueScale(at: [number, number], px: [number, number]) {
  const k = (px[1] - px[0]) / (at[1] - at[0]);
  return (v: number) => px[0] + (v - at[0]) * k;
}

describe("distribution groups", () => {
  it("groups values by the index in first-seen order, with Tukey's summary of each", () => {
    const { groups, extent } = distributionGroups(WAITS, "day", "minutes");
    expect(groups.map((g) => g.name)).toEqual(["Mon", "Tue", "Wed"]);
    expect(groups[0]!.summary).toEqual(boxSummary(MON));
    expect(groups[0]!.summary).toMatchObject({
      count: 10,
      q1: 15,
      median: 17,
      q3: 20.5,
      lowerWhisker: 12,
      upperWhisker: 22,
      outliers: [48],
    });
    expect(extent).toEqual([8, 48]);
    expect(distributionDomain(extent)).toEqual([0, 50]);
    // One value, or many the same, sits mid-axis.
    expect(distributionDomain([5, 5])).toEqual([4.4, 5.6]);
    expect(distributionDomain(null)).toBeNull();
  });

  it("leaves out values that aren't numbers, and keeps a group that has none", () => {
    const { groups } = distributionGroups(
      [
        { day: "Mon", minutes: 3 },
        { day: "Mon", minutes: null },
        { day: "Tue", minutes: "" },
      ],
      "day",
      "minutes",
    );
    expect(groups.map((g) => [g.name, g.values, g.summary?.count ?? null])).toEqual([
      ["Mon", [3], 1],
      ["Tue", [], null],
    ]);
  });

  it("gives a ridgeline a row per group, the first with room to rise", () => {
    expect(ridgelineHeight(1)).toBe(80);
    expect(ridgelineHeight(8)).toBe(304);
  });
});

describe("distribution chart", () => {
  it("draws a box per group from the first quartile to the third, the median across it", async () => {
    const { box } = stage();
    const chart = mountChart(box, SPEC, distributionRenderer);
    await settle();
    const groups = groupsOf(box);
    expect(groups).toHaveLength(3);
    const rects = groups.map((g) => g.querySelector(`.${S.box}`)!);
    expect(new Set(rects.map((r) => r.getAttribute("fill")))).toEqual(
      new Set(["var(--color-chart-1)"]),
    );
    // Mon's box runs from 15 to 20.5 and Wed's from 25 to 33: one value axis.
    const mon = rects[0]!;
    const wed = rects[2]!;
    const y = valueScale([20.5, 33], [num(mon, "y"), num(wed, "y")]);
    expect(num(mon, "y") + num(mon, "height")).toBeCloseTo(y(15), 1);
    expect(num(wed, "y") + num(wed, "height")).toBeCloseTo(y(25), 1);
    // Tue's box, read off the same axis.
    expect(num(rects[1]!, "y")).toBeCloseTo(y(13.5), 1);
    // The median across each box, as wide as it.
    const medians = groups.map((g) => g.querySelector(`.${S.median}`)!);
    expect(medians.map((m) => num(m, "y1"))).toEqual(
      [17, 12, 30].map((v) => expect.closeTo(y(v), 1)),
    );
    expect(num(medians[0]!, "x2") - num(medians[0]!, "x1")).toBeCloseTo(num(mon, "width"), 1);
    // Groups left to right in the order they first appear.
    const xs = rects.map((r) => num(r, "x"));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    chart.destroy();
  });

  it("runs whiskers to the furthest values within 1.5 × IQR, and dots each value past them", async () => {
    const { box } = stage();
    const chart = mountChart(box, SPEC, distributionRenderer);
    await settle();
    const [mon] = groupsOf(box);
    const rect = mon!.querySelector(`.${S.box}`)!;
    const wed = groupsOf(box)[2]!.querySelector(`.${S.box}`)!;
    const y = valueScale([20.5, 33], [num(rect, "y"), num(wed, "y")]);
    // `M c,low V q1 M c,q3 V high`, then a cap at each end.
    const d = mon!.querySelector(`.${S.whisker}`)!.getAttribute("d")!;
    const ys = [...d.matchAll(/M-?[\d.]+,(-?[\d.]+)V(-?[\d.]+)/g)].flatMap((m) => [+m[1]!, +m[2]!]);
    expect(ys).toEqual([12, 15, 20.5, 22].map((v) => expect.closeTo(y(v), 1)));
    // Monday's 48 is past its upper whisker, so it is a dot; no one else's is.
    const outliers = box.querySelectorAll(`.${S.outlier}`);
    expect(outliers).toHaveLength(1);
    expect(num(outliers[0]!, "cy")).toBeCloseTo(y(48), 1);
    expect(num(outliers[0]!, "r")).toBe(4);
    expect(mon!.contains(outliers[0]!)).toBe(true);
    chart.destroy();
  });

  it("dodges outliers of the same value aside rather than drawing one over another", async () => {
    const { box } = stage();
    // Six 10s and six 11s, then three 30s past the whisker at 11.
    const data = [10, 10, 10, 10, 10, 10, 11, 11, 11, 11, 11, 11, 30, 30, 30].map((minutes) => ({
      day: "Mon",
      minutes,
    }));
    const chart = mountChart(box, { ...SPEC, data }, distributionRenderer);
    await settle();
    const dots = [...box.querySelectorAll(`.${S.outlier}`)].map((c) => ({
      x: num(c, "cx"),
      y: num(c, "cy"),
    }));
    expect(dots).toHaveLength(3);
    for (const a of dots)
      for (const b of dots)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(8);
    chart.destroy();
  });

  it("draws a violin per group, mirrored, ending at its least and most values", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...SPEC, variant: "violin" }, distributionRenderer);
    await settle();
    const groups = groupsOf(box);
    expect(box.querySelectorAll(`.${S.violin}`)).toHaveLength(3);
    expect(box.querySelectorAll(`.${S.box}`)).toHaveLength(0);
    for (const g of groups) {
      const d = g.querySelector(`.${S.violin}`)!.getAttribute("d")!;
      const points = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => ({
        x: +m[1]!,
        y: +m[2]!,
      }));
      // Down one side and back up the other, each point mirrored.
      expect(points).toHaveLength(128);
      const centre = (points[0]!.x + points[127]!.x) / 2;
      for (let i = 0; i < 64; i++) {
        expect(points[i]!.y).toBeCloseTo(points[127 - i]!.y, 2);
        expect(points[i]!.x - centre).toBeCloseTo(centre - points[127 - i]!.x, 1);
      }
      // Inside: the quartiles, and the median as a hollow dot.
      expect(g.querySelector(`.${S.inner}`)).not.toBeNull();
      expect(g.querySelector(`circle.${S.median}`)).not.toBeNull();
    }
    // Monday's violin ends at 12 and 48: its ends are its inner box's
    // quartiles' axis, read off the same scale.
    const mon = groups[0]!;
    const inner = mon.querySelector(`.${S.inner}`)!;
    const y = valueScale([20.5, 15], [num(inner, "y"), num(inner, "y") + num(inner, "height")]);
    const d = mon.querySelector(`.${S.violin}`)!.getAttribute("d")!;
    const ends = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => +m[2]!);
    expect(Math.max(...ends)).toBeCloseTo(y(12), 0);
    expect(Math.min(...ends)).toBeCloseTo(y(48), 0);
    expect(box.querySelectorAll(`.${S.outlier}`)).toHaveLength(0);
    chart.destroy();
  });

  it("lays a ridge per group along its own row, top to bottom, each a fill under a line", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...SPEC, variant: "ridgeline" }, distributionRenderer);
    await settle();
    const groups = groupsOf(box);
    expect(groups).toHaveLength(3);
    const baselines = groups.map((g) => {
      const d = g.querySelector(`.${S.ridge}`)!.getAttribute("d")!;
      return Number(/^M-?[\d.]+,(-?[\d.]+)/.exec(d)![1]);
    });
    expect(baselines).toEqual([...baselines].sort((a, b) => a - b));
    for (const g of groups) {
      expect(g.querySelector(`.${S.ridgeBack}`)!.getAttribute("d")).toBe(
        g.querySelector(`.${S.ridge}`)!.getAttribute("d"),
      );
      const line = g.querySelector(`.${S.ridgeLine}`)!.getAttribute("d")!;
      expect(line.split("L")).toHaveLength(100);
    }
    // The tallest ridge rises a row and a half: past the row above.
    const step = baselines[1]! - baselines[0]!;
    const peaks = groups.map((g, i) => {
      const d = g.querySelector(`.${S.ridgeLine}`)!.getAttribute("d")!;
      const ys = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => +m[2]!);
      return baselines[i]! - Math.min(...ys);
    });
    expect(Math.max(...peaks)).toBeCloseTo(step * 1.5, 0);
    chart.destroy();
  });

  it("swarms a dot per value, none over another, the same way every time", async () => {
    const draw = async () => {
      const { box } = stage();
      const chart = mountChart(box, { ...SPEC, variant: "beeswarm" }, distributionRenderer);
      await settle();
      const dots = [...box.querySelectorAll(`.${S.dot}`)].map((c) => ({
        x: num(c, "cx"),
        y: num(c, "cy"),
        r: num(c, "r"),
      }));
      chart.destroy();
      box.parentElement!.remove();
      return dots;
    };
    const dots = await draw();
    expect(dots).toHaveLength(WAITS.length);
    for (const a of dots) {
      expect(a.r).toBe(4);
      for (const b of dots)
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(8);
    }
    expect(await draw()).toEqual(dots);
  });

  it("steps through the groups with each one's summary, as the table gives it", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, SPEC, distributionRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe(
      "Mon. Count: 10, Min: 12, Q1: 15, Median: 17, Q3: 20.5, Max: 48, Outliers: 1",
    );
    expect(groupsOf(box)[0]!.classList.contains("chart__mark--active")).toBe(true);
    press("ArrowRight");
    expect(live.textContent).toBe(
      "Tue. Count: 8, Min: 8, Q1: 10.5, Median: 12, Q3: 13.5, Max: 16, Outliers: 0",
    );
    press("End");
    expect(live.textContent).toMatch(/^Wed\. Count: 9/);
    chart.destroy();
  });

  it("names the summary's columns as asked", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(
      box,
      { ...SPEC, variant: "beeswarm", labels: { count: "n", outliers: "Far out" } },
      distributionRenderer,
    );
    await settle();
    press("Home");
    expect(live.textContent).toBe(
      "Mon. n: 10, Min: 12, Q1: 15, Median: 17, Q3: 20.5, Max: 48, Far out: 1",
    );
    chart.destroy();
  });

  it("redraws in place for new data, and from scratch for a new variant", async () => {
    const { box } = stage();
    const chart = mountChart(box, SPEC, distributionRenderer);
    await settle();
    const first = groupsOf(box)[0];
    chart.update({ ...SPEC, data: WAITS.filter((r) => r.day !== "Wed") });
    await settle();
    expect(groupsOf(box)).toHaveLength(2);
    expect(groupsOf(box)[0]).toBe(first);
    chart.update({ ...SPEC, variant: "violin" });
    await settle();
    expect(box.querySelectorAll(`.${S.violin}`)).toHaveLength(3);
    expect(box.querySelectorAll(`.${S.box}`)).toHaveLength(0);
    chart.destroy();
  });

  it("draws nothing for a group without values, and still names it", async () => {
    const { box } = stage();
    const data = [...WAITS, { day: "Thu", minutes: null }];
    const chart = mountChart(box, { ...SPEC, data }, distributionRenderer);
    await settle();
    const groups = groupsOf(box);
    expect(groups).toHaveLength(4);
    expect(num(groups[3]!.querySelector(`.${S.box}`)!, "height")).toBe(0);
    expect(groups[3]!.querySelector(`.${S.whisker}`)!.getAttribute("d")).toBe("M0,0");
    const ticks = [...box.querySelectorAll(".tick text")].map((t) => t.textContent);
    expect(ticks).toContain("Thu");
    chart.destroy();
  });
});
