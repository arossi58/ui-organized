// @vitest-environment jsdom
/**
 * The funnel chart, in jsdom: a bar per stage centred on one line, the bands
 * between them, each stage's value past its bar and the share of the stage
 * before in the band, and the keyboard's steps through them.
 *
 * jsdom lays nothing out, but Unovis still runs its scales on the plot's size,
 * so each bar's place is read off its attributes. Which stage the pointer reads
 * needs real layout, so the browser tests cover it
 * (apps/storybook/interaction/charts.spec.ts).
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Axis } from "@unovis/ts/components/axis";

import { FunnelStages } from "../custom/funnel.js";
import { mountChart } from "../mount.js";
import { installChartTestDom } from "../testing.js";
import { funnelRenderer, type FunnelChartSpec } from "./funnel.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

/** A sign-up funnel: 40% of visitors sign up, 37.5% of them start a trial, 30% of those pay. */
const SIGNUPS = [
  { stage: "Visited", people: 12_000 },
  { stage: "Signed up", people: 4_800 },
  { stage: "Started a trial", people: 1_800 },
  { stage: "Paid", people: 540 },
];

const FUNNEL: FunnelChartSpec = {
  kind: "funnel",
  data: SIGNUPS,
  index: "stage",
  value: "people",
  valueLabel: "People",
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

const S = FunnelStages.selectors;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const stages = (el: HTMLElement) => [...el.querySelectorAll(`.${S.stage}`)];
/** Each stage's bar: its fill and rect. */
const bars = (el: HTMLElement) =>
  stages(el).map((g) => {
    const r = g.querySelector(`.${S.bar}`)!;
    return {
      fill: r.getAttribute("fill"),
      x: num(r, "x"),
      y: num(r, "y"),
      width: num(r, "width"),
      height: num(r, "height"),
    };
  });
/** Each band's corners, from its path: `M a L b L c L d Z`. */
const bands = (el: HTMLElement) =>
  stages(el).map((g) => {
    const d = g.querySelector(`.${S.band}`)!.getAttribute("d") ?? "";
    return [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => ({ x: +m[1]!, y: +m[2]! }));
  });
const texts = (el: HTMLElement, selector: string) =>
  [...el.querySelectorAll(selector)].map((t) => ({
    text: t.textContent,
    x: num(t, "x"),
    y: num(t, "y"),
    anchor: t.getAttribute("text-anchor"),
  }));
const values = (el: HTMLElement) => texts(el, ".chart__value-label");
const rates = (el: HTMLElement) => texts(el, `.${S.rate}`);

describe("funnel chart", () => {
  it("centres each stage's bar on one line, down the plot in the data's order", async () => {
    const { box } = stage();
    const chart = mountChart(box, FUNNEL, funnelRenderer);
    await settle();
    const drawn = bars(box);
    expect(drawn).toHaveLength(4);
    expect(new Set(drawn.map((b) => b.fill))).toEqual(new Set(["var(--color-chart-1)"]));
    // One middle line.
    const centres = drawn.map((b) => b.x + b.width / 2);
    for (const c of centres) expect(c).toBeCloseTo(centres[0]!, 1);
    // Each bar's length in proportion to its value.
    for (const [i, row] of SIGNUPS.entries())
      expect(drawn[i]!.width / drawn[0]!.width).toBeCloseTo(row.people / 12_000, 2);
    const ys = drawn.map((b) => b.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    // The stages' names, and no value axis: a centred bar's ends are not values.
    expect(box.querySelectorAll(`.${Axis.selectors.axis}`)).toHaveLength(1);
    chart.destroy();
  });

  it("joins each stage to the next with a band from bar edge to bar edge", async () => {
    const { box } = stage();
    const chart = mountChart(box, FUNNEL, funnelRenderer);
    await settle();
    const drawn = bars(box);
    const drawnBands = bands(box);
    // None into the first stage.
    expect(drawnBands[0]).toHaveLength(0);
    for (let i = 1; i < drawn.length; i++) {
      const [a, b, c, d] = drawnBands[i]!;
      const above = drawn[i - 1]!;
      const below = drawn[i]!;
      // A gap's width clear of each bar.
      expect(a!.y).toBeCloseTo(above.y + above.height + 2, 1);
      expect(c!.y).toBeCloseTo(below.y - 2, 1);
      // From the one bar's straight edge to the other's, in by the rounding.
      expect(a!.x).toBeCloseTo(above.x + 4, 1);
      expect(b!.x).toBeCloseTo(above.x + above.width - 4, 1);
      expect(c!.x).toBeLessThan(b!.x);
      expect(d!.x).toBeGreaterThan(a!.x);
    }
    chart.destroy();
  });

  it("joins two thin stages with a ribbon half their length", async () => {
    // Too short for their rounding to leave a straight edge: 14 and 11 of 640.
    const { box } = stage();
    const data = [
      { stage: "Applied", people: 640 },
      { stage: "Offered", people: 14 },
      { stage: "Hired", people: 11 },
    ];
    const chart = mountChart(box, { ...FUNNEL, data }, funnelRenderer);
    await settle();
    const drawn = bars(box);
    expect(drawn[2]!.width).toBeLessThan(8);
    const [a, b, c, d] = bands(box)[2]!;
    expect(b!.x - a!.x).toBeCloseTo(drawn[1]!.width / 2, 1);
    expect(c!.x - d!.x).toBeCloseTo(drawn[2]!.width / 2, 1);
    chart.destroy();
  });

  it("writes each value past its bar's end, and the share of the stage before in the band", async () => {
    const { box } = stage();
    const chart = mountChart(box, FUNNEL, funnelRenderer);
    await settle();
    const drawn = bars(box);
    const written = values(box);
    expect(written.map((l) => l.text)).toEqual(["12,000", "4,800", "1,800", "540"]);
    written.forEach((l, i) => {
      expect(l.anchor).toBe("start");
      expect(l.x).toBeGreaterThan(drawn[i]!.x + drawn[i]!.width);
    });
    const shares = rates(box);
    expect(shares.map((r) => r.text)).toEqual(["40%", "37.5%", "30%"]);
    const centre = drawn[0]!.x + drawn[0]!.width / 2;
    shares.forEach((r, i) => {
      expect(r.x).toBeCloseTo(centre, 1);
      expect(r.y).toBeGreaterThan(drawn[i]!.y + drawn[i]!.height);
      expect(r.y).toBeLessThan(drawn[i + 1]!.y);
    });
    chart.update({ ...FUNNEL, valueLabels: false });
    await settle();
    expect(values(box)).toHaveLength(0);
    expect(rates(box)).toHaveLength(3);
    chart.update({ ...FUNNEL, conversionLabels: false });
    await settle();
    expect(values(box)).toHaveLength(4);
    expect(rates(box)).toHaveLength(0);
    chart.destroy();
  });

  it("runs stages across when vertical, with values over the bars", async () => {
    const { box } = stage();
    const chart = mountChart(box, { ...FUNNEL, orientation: "vertical" }, funnelRenderer);
    await settle();
    const drawn = bars(box);
    const xs = drawn.map((b) => b.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    const middles = drawn.map((b) => b.y + b.height / 2);
    for (const m of middles) expect(m).toBeCloseTo(middles[0]!, 1);
    const written = values(box);
    written.forEach((l, i) => {
      expect(l.anchor).toBe("middle");
      expect(l.y).toBeLessThan(drawn[i]!.y);
    });
    chart.destroy();
  });

  it("leaves out a share that does not fit between the bars", async () => {
    // Four columns in 120px: too little room between them for "37.5%".
    const { box } = stage(120);
    const chart = mountChart(box, { ...FUNNEL, orientation: "vertical" }, funnelRenderer);
    await settle();
    expect(bars(box)).toHaveLength(4);
    expect(rates(box).length).toBeLessThan(3);
    chart.destroy();
  });

  it("steps through the stages with the value and both shares", async () => {
    const { box, live, press } = stage();
    const chart = mountChart(box, FUNNEL, funnelRenderer);
    await settle();
    press("Home");
    expect(live.textContent).toBe("Visited. People: 12,000, Overall: 100%");
    press("ArrowDown");
    expect(live.textContent).toBe("Signed up. People: 4,800, Conversion: 40%, Overall: 40%");
    expect(stages(box)[1]!.classList.contains("chart__mark--active")).toBe(true);
    press("End");
    expect(live.textContent).toBe("Paid. People: 540, Conversion: 30%, Overall: 4.5%");
    chart.update({ ...FUNNEL, labels: { conversion: "From before", overall: "From visits" } });
    await settle();
    press("End");
    expect(live.textContent).toBe("Paid. People: 540, From before: 30%, From visits: 4.5%");
    chart.destroy();
  });

  it("draws a missing stage as nothing, and no share after it", async () => {
    const { box, live, press } = stage();
    const data = [
      { stage: "Visited", people: 100 },
      { stage: "Signed up", people: null },
      { stage: "Paid", people: 20 },
    ];
    const chart = mountChart(box, { ...FUNNEL, data }, funnelRenderer);
    await settle();
    expect(bars(box)[1]!.width).toBe(0);
    // Nothing reached the stage before Paid, so no share of it did.
    expect(rates(box).map((r) => r.text)).toEqual(["0%"]);
    press("End");
    expect(live.textContent).toBe("Paid. People: 20, Overall: 20%");
    chart.destroy();
  });
});
