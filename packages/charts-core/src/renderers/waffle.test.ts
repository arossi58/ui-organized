// @vitest-environment jsdom
/**
 * The waffle, in jsdom: a hundred squares shared among the parts by the
 * largest remainder, coloured by part in the data's order, the rest of a
 * `total` left unfilled, and the keyboard's steps through the parts.
 *
 * Which part the pointer reads needs real layout, so the browser tests cover
 * it (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { GridCells } from "../custom/cells.js";
import { mountChart } from "../mount.js";
import { chartColorVar } from "../series.js";
import { installChartTestDom } from "../testing.js";
import {
  largestRemainder,
  WAFFLE_CELL_CLASS,
  waffleLayout,
  waffleRenderer,
  type WaffleChartSpec,
} from "./waffle.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** Where readers came from: thirds that don't divide 100 evenly. */
const SOURCES = [
  { source: "Search", visits: 50 },
  { source: "Direct", visits: 25 },
  { source: "Social", visits: 25 },
];

const WAFFLE: WaffleChartSpec = {
  kind: "waffle",
  data: SOURCES,
  index: "source",
  value: "visits",
  height: 240,
  locale: "en-US",
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** The frame's stage, as an adapter renders it. */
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

const S = GridCells.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const squares = (el: HTMLElement) =>
  [...el.querySelectorAll(`.${S.cell}`)].map((g) => {
    const r = g.querySelector(`.${S.fill}`)!;
    return {
      fill: r.getAttribute("fill"),
      empty: r.classList.contains(S.empty),
      x: num(r, "x"),
      y: num(r, "y"),
      width: num(r, "width"),
      height: num(r, "height"),
      waffle: g.classList.contains(WAFFLE_CELL_CLASS),
    };
  });
const count = <T>(list: T[], pick: (t: T) => unknown) => {
  const out = new Map<unknown, number>();
  for (const t of list) out.set(pick(t), (out.get(pick(t)) ?? 0) + 1);
  return Object.fromEntries(out);
};

describe("largestRemainder", () => {
  it("rounds shares to whole counts that add up exactly", () => {
    expect(largestRemainder([1, 1, 1], 100)).toEqual([34, 33, 33]);
    expect(largestRemainder([50, 25, 25], 100)).toEqual([50, 25, 25]);
    // 66.67, 16.67 and 16.67: the largest fraction goes first, ties to the earlier.
    expect(largestRemainder([4, 1, 1], 100)).toEqual([67, 17, 16]);
    expect(largestRemainder([0.4, 99.6], 100)).toEqual([0, 100]);
  });

  it("counts nothing for a negative or missing size, and nothing at all with none", () => {
    expect(largestRemainder([-5, 10], 100)).toEqual([0, 100]);
    expect(largestRemainder([Number.NaN, 3], 10)).toEqual([0, 10]);
    expect(largestRemainder([0, 0], 100)).toEqual([0, 0]);
  });
});

describe("waffleLayout", () => {
  it("shares the hundred squares among the parts", () => {
    const layout = waffleLayout({
      ...WAFFLE,
      data: [
        { source: "A", visits: 1 },
        { source: "B", visits: 2 },
      ],
    });
    expect(layout.counts).toEqual([33, 67]);
    expect(layout.rest).toBe(0);
    expect(layout.whole).toBe(3);
  });

  it("leaves the squares past the parts unfilled when a total is the whole", () => {
    const layout = waffleLayout({
      ...WAFFLE,
      data: [{ source: "Renewed", visits: 73 }],
      total: 120,
    });
    expect(layout.whole).toBe(120);
    // 60.8 and 39.2 of 100.
    expect(layout.counts).toEqual([61]);
    expect(layout.rest).toBe(39);
  });

  it("ignores a total below the parts' sum", () => {
    const layout = waffleLayout({ ...WAFFLE, total: 10 });
    expect(layout.whole).toBe(100);
    expect(layout.rest).toBe(0);
  });

  it("shares the grid among the shown parts when one is hidden", () => {
    const layout = waffleLayout({ ...WAFFLE, hidden: ["Direct"] });
    expect(layout.counts).toEqual([67, 0, 33]);
  });

  it("draws every square unfilled when there is nothing to share", () => {
    const layout = waffleLayout({ ...WAFFLE, data: [{ source: "A", visits: 0 }] });
    expect(layout.counts).toEqual([0]);
    expect(layout.rest).toBe(100);
  });
});

describe("waffle", () => {
  it("draws a hundred squares, part by part in the data's order, row by row", async () => {
    const { box } = stage();
    const chart = mountChart(box, WAFFLE, waffleRenderer);
    await settle();
    const drawn = squares(box);
    expect(drawn).toHaveLength(100);
    expect(drawn.every((s) => s.waffle)).toBe(true);
    expect(count(drawn, (s) => s.fill)).toEqual({
      [chartColorVar(1)]: 50,
      [chartColorVar(2)]: 25,
      [chartColorVar(3)]: 25,
    });
    expect(drawn[0]!.fill).toBe(chartColorVar(1));
    expect(drawn[49]!.fill).toBe(chartColorVar(1));
    expect(drawn[50]!.fill).toBe(chartColorVar(2));
    expect(drawn[99]!.fill).toBe(chartColorVar(3));
    // Square, ten across: the 11th square starts the second row under the first.
    expect(drawn[0]!.width).toBe(drawn[0]!.height);
    expect(drawn[10]!.x).toBe(drawn[0]!.x);
    expect(drawn[10]!.y).toBeGreaterThan(drawn[0]!.y);
    expect(drawn[1]!.x).toBeGreaterThan(drawn[0]!.x);
    chart.destroy();
  });

  it("leaves the rest of a total unfilled, as outlines", async () => {
    const { box } = stage();
    const chart = mountChart(
      box,
      { ...WAFFLE, data: [{ source: "Renewed", visits: 73 }], total: 100 },
      waffleRenderer,
    );
    await settle();
    const drawn = squares(box);
    expect(drawn.filter((s) => s.empty)).toHaveLength(27);
    expect(drawn.slice(73).every((s) => s.empty && s.fill === null)).toBe(true);
    chart.destroy();
  });

  it("steps through the parts from the keyboard, picks out each one's squares, and says it", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, WAFFLE, waffleRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Search, 50%: 50");
    expect(box.querySelectorAll(".chart__mark--active")).toHaveLength(50);
    press("ArrowRight");
    expect(live.textContent).toBe("Direct, 25%: 25");
    const active = [...box.querySelectorAll(".chart__mark--active")];
    expect(active).toHaveLength(25);
    expect(active.every((el) => el.getAttribute("unovis-series-key") === "key:Direct")).toBe(true);
    press("End");
    expect(live.textContent).toBe("Social, 25%: 25");
    press("Escape");
    expect(box.querySelectorAll(".chart__mark--active")).toHaveLength(0);
    chart.destroy();
  });

  it("steps only through the parts shown, and shares the grid among them", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...WAFFLE, hidden: ["Search"] }, waffleRenderer);
    await settle();
    expect(count(squares(box), (s) => s.fill)).toEqual({
      [chartColorVar(2)]: 50,
      [chartColorVar(3)]: 50,
    });
    press("ArrowRight");
    expect(live.textContent).toBe("Direct, 50%: 25");
    chart.destroy();
  });

  it("sets back every other part's squares for a legend entry", async () => {
    const { box } = stage();
    // The renderer itself: the legend's driver needs a frame around the plot.
    const chart = waffleRenderer.create(box, WAFFLE);
    await settle();
    chart.highlight!("Social");
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(75);
    chart.highlight!(null);
    expect(box.querySelectorAll(".chart__mark--muted")).toHaveLength(0);
    chart.destroy();
  });

  it("has no steps without readouts", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, { ...WAFFLE, tooltip: false }, waffleRenderer);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("");
    chart.destroy();
  });
});
