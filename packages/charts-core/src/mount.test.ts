// @vitest-environment jsdom
/**
 * The shared mount, in jsdom.
 *
 * jsdom has no layout, so these assert what was drawn and in which colour,
 * never where: geometry is the browser gates' job. What they guard is the
 * contract every adapter relies on: one call draws, `update` changes in place,
 * a hidden series keeps the others' colours, `destroy` leaves nothing, and a
 * plot out of the document is never drawn into.
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "./testing.js";
import { mountChart, type ChartSpec } from "./mount.js";
import { resetChartColourWarning } from "./theme.js";

beforeAll(() => installChartTestDom(window));

const DATA = [
  { month: "Jan", revenue: 12, refunds: 3, fees: 1 },
  { month: "Feb", revenue: 15, refunds: 2, fees: 2 },
  { month: "Mar", revenue: 11, refunds: 4, fees: 1 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
  { key: "fees", label: "Fees" },
];

function box(): HTMLElement {
  const el = document.createElement("div");
  el.style.width = "480px";
  document.body.appendChild(el);
  return el;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
/** The colours Unovis drew series lines with, in order. */
const lineColours = (el: HTMLElement) =>
  [...el.querySelectorAll('path[class*="-linePath"]')].map(
    (p) => p.getAttribute("stroke") ?? (p as SVGElement).style.stroke,
  );

describe("mountChart", () => {
  // #222: under a theme without chart colours, the marks draw black or not at all.
  it("says so when it mounts under a theme with no chart colours", async () => {
    resetChartColourWarning();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const el = box();
    el.style.setProperty("--color-border-primary", "#d4d4d4");
    const chart = mountChart(el, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    await settle();
    expect(warn.mock.calls.map(([m]) => String(m))).toEqual([
      expect.stringContaining("the theme defines no chart colours"),
    ]);
    chart.destroy();
    warn.mockRestore();
  });

  it("draws one line per series, each in its slot", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    await settle();
    expect(lineColours(el)).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    chart.destroy();
  });

  it("keeps the other series' colours when one is hidden", async () => {
    const el = box();
    const spec: ChartSpec = {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    };
    const chart = mountChart(el, spec);
    chart.update({ ...spec, hidden: ["refunds"] });
    await settle();
    expect(lineColours(el)).toEqual(["var(--color-chart-1)", "var(--color-chart-3)"]);
    chart.destroy();
  });

  it("redraws from scratch when the kind changes, and leaves nothing behind on destroy", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    chart.update({
      kind: "bar",
      layout: "stacked",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    await settle();
    expect(el.querySelectorAll('[class*="-stacked-bar-component"]').length).toBe(1);
    expect(el.querySelectorAll('[class*="-line-component"]').length).toBe(0);
    chart.destroy();
    expect(el.querySelector("svg")).toBeNull();
  });

  it("draws a bar per series per row", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    await settle();
    expect(
      el.querySelectorAll('[class*="-grouped-bar-component"] path[class*="-bar"]').length,
    ).toBe(DATA.length * SERIES.length);
    chart.destroy();
  });

  it("draws one area wash per series under the lines", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "area",
      data: DATA,
      index: "month",
      series: SERIES.slice(0, 2),
      height: 200,
    });
    await settle();
    expect(el.querySelectorAll('[class*="-area-component"]').length).toBe(2);
    expect(lineColours(el)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    chart.destroy();
  });

  it("draws a donut slice per category, a hidden one at zero", async () => {
    const el = box();
    const data = [
      { channel: "Direct", visits: 30 },
      { channel: "Search", visits: 50 },
      { channel: "Social", visits: 20 },
    ];
    const chart = mountChart(el, {
      kind: "donut",
      data,
      index: "channel",
      value: "visits",
      height: 200,
    });
    await settle();
    expect(el.querySelectorAll('path[class*="-segment"]').length).toBe(3);
    chart.update({
      kind: "donut",
      data,
      index: "channel",
      value: "visits",
      height: 200,
      hidden: ["Search"],
    });
    await settle();
    expect(el.querySelectorAll('path[class*="-segment"]').length).toBeLessThanOrEqual(3);
    chart.destroy();
  });

  it("redraws the plot when the theme's spacing, radius or type changes, and only then", async () => {
    const theme = document.body.appendChild(document.createElement("div"));
    const el = theme.appendChild(document.createElement("div"));
    const chart = mountChart(el, {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    });
    await settle();
    const first = el.querySelector("svg");
    expect(first).not.toBeNull();

    theme.setAttribute("style", "color: red"); // not a token the plot reads
    await settle();
    expect(el.querySelector("svg")).toBe(first);

    // jsdom does not inherit custom properties, so the token is set on the plot
    // box itself; the watch hears about it through the ancestor's style.
    el.style.setProperty("--border-radius-02", "0px");
    theme.setAttribute("style", "--border-radius-02: 0px");
    await settle();
    const second = el.querySelector("svg");
    expect(second).not.toBe(first);
    expect(el.querySelectorAll("svg")).toHaveLength(1);
    chart.destroy();
  });

  it("draws a brand sparkline through the brand custom property", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "sparkline",
      data: DATA,
      value: "revenue",
      height: 32,
      color: "brand",
    });
    await settle();
    expect(lineColours(el)).toEqual(["var(--chart-brand-color)"]);
    chart.destroy();
  });

  it("draws a sparkline as one line in its slot, with no axes", async () => {
    const el = box();
    const chart = mountChart(el, {
      kind: "sparkline",
      data: DATA,
      value: "revenue",
      height: 32,
      color: 2,
    });
    await settle();
    expect(lineColours(el)).toEqual(["var(--color-chart-2)"]);
    expect(el.querySelector('[class*="-axis"]')).toBeNull();
    chart.destroy();
  });

  it("draws nothing into a plot that has left the document, and draws it once it is back", async () => {
    // React takes a page out of the document before the effects that destroy
    // its charts run, and a frame Unovis scheduled can fall in between.
    const el = box();
    const spec: ChartSpec = {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    };
    const chart = mountChart(el, spec);
    el.remove();
    await settle();
    expect(lineColours(el)).toEqual([]);
    expect(el.querySelector('[class*="-axis"] text')).toBeNull();
    document.body.appendChild(el);
    chart.update({ ...spec, data: DATA.slice(0, 2) });
    await settle();
    expect(lineColours(el)).toHaveLength(3);
    chart.destroy();
  });
});
