// The Svelte charts in jsdom. React's react-charts tests are the twin; the
// parity gate compares the two libraries' markup directly.
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import {
  BarChart,
  ComposedChart,
  DonutChart,
  DotChart,
  FunnelChart,
  GaugeChart,
  LineChart,
  RadarChart,
  RadialChart,
  ScatterChart,
  Sparkline,
  WaterfallChart,
} from "./index.js";

beforeAll(() => installChartTestDom(window));

const DATA = [
  { month: "Jan", revenue: 1200, refunds: 80 },
  { month: "Feb", revenue: 1480, refunds: 95 },
  { month: "Mar", revenue: 1310, refunds: 60 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
];

let target: HTMLElement;
let app: Record<string, unknown> | undefined;
afterEach(() => {
  if (app) unmount(app);
  app = undefined;
  target?.remove();
});

async function render(component: never, props: Record<string, unknown>) {
  target = document.createElement("div");
  document.body.appendChild(target);
  app = mount(component, { target, props });
  flushSync();
  await new Promise((r) => setTimeout(r, 50));
  return target;
}

const lineColours = (el: Element) =>
  [...el.querySelectorAll('path[class*="-linePath"]')].map((p) => p.getAttribute("stroke"));

// No server-render case here: this suite compiles components for the browser,
// and svelte/server cannot render a client build. The parity gate's SSR suite
// renders the Svelte charts on the server and compares them with React's.

describe("legend", () => {
  it("hides a series on click and keeps the other's colour", async () => {
    const onHiddenSeriesChange = vi.fn();
    const el = await render(LineChart as never, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
      onHiddenSeriesChange,
    });
    expect(lineColours(el)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="revenue"]')!.click();
    flushSync();
    await new Promise((r) => setTimeout(r, 50));
    expect(onHiddenSeriesChange).toHaveBeenCalledWith(["revenue"]);
    expect(lineColours(el)).toEqual(["var(--color-chart-2)"]);
  });
});

describe("view", () => {
  it("toggles between the plot and the table", async () => {
    const onViewChange = vi.fn();
    const el = await render(BarChart as never, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
      onViewChange,
    });
    el.querySelector<HTMLButtonElement>(".chart__view-toggle")!.click();
    flushSync();
    expect(el.querySelector("figure")!.getAttribute("data-view")).toBe("table");
    expect(onViewChange).toHaveBeenCalledWith("table");
  });
});

describe("ScatterChart", () => {
  it("draws a point per row and keys its groups with dots", async () => {
    const el = await render(ScatterChart as never, {
      label: "Spend and revenue",
      data: [
        { channel: "Search", spend: 1200, revenue: 4800 },
        { channel: "Social", spend: 400, revenue: 900 },
      ],
      x: "spend",
      y: "revenue",
      group: "channel",
      locale: "en-US",
    });
    expect(el.querySelectorAll('g[class*="-point"]:not([class*="-point-group"])')).toHaveLength(2);
    expect(el.querySelectorAll(".chart__key--point")).toHaveLength(2);
  });
});

describe("DotChart", () => {
  it("draws a row per category with a stem per value, and keys series with dots", async () => {
    const el = await render(DotChart as never, {
      label: "Revenue by month",
      data: DATA,
      index: "month",
      series: SERIES,
      variant: "lollipop",
      locale: "en-US",
    });
    expect(el.querySelectorAll(".chart__dot-row")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__dot-stem")).toHaveLength(6);
    expect(el.querySelectorAll(".chart__key--point")).toHaveLength(2);
  });
});

describe("ComposedChart", () => {
  it("draws bars and an area on the left axis and keys each as drawn", async () => {
    const el = await render(ComposedChart as never, {
      label: "Revenue and refunds",
      data: DATA,
      index: "month",
      series: [
        { key: "revenue", label: "Revenue", type: "bar" },
        { key: "refunds", label: "Refunds", type: "area" },
      ],
      locale: "en-US",
    });
    expect(el.querySelectorAll('[class*="-barGroup"]')).toHaveLength(3);
    expect(el.querySelectorAll('path[class*="-area"]').length).toBeGreaterThan(0);
    expect(el.querySelector(".chart__axis-right")).toBeNull();
    expect(el.querySelectorAll(".chart__key--rect")).toHaveLength(1);
    expect(el.querySelectorAll(".chart__key--line")).toHaveLength(1);
  });
});

describe("WaterfallChart", () => {
  it("floats a bar per step, keys the kinds it has, and tables each step's change and total", async () => {
    const onHiddenSeriesChange = vi.fn();
    const el = await render(WaterfallChart as never, {
      label: "Operating profit",
      data: [
        { line: "Revenue", amount: 520 },
        { line: "Costs", amount: -210 },
        { line: "Profit", subtotal: true },
      ],
      index: "line",
      value: "amount",
      total: "subtotal",
      locale: "en-US",
      onHiddenSeriesChange,
    });
    expect(el.querySelector("figure")?.classList.contains("chart--waterfall")).toBe(true);
    expect(el.querySelectorAll(".chart__waterfall-step")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__waterfall-connector")).toHaveLength(2);
    expect([...el.querySelectorAll(".chart__value-label")].map((t) => t.textContent)).toEqual([
      "+520",
      "-210",
      "310",
    ]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Revenue", "+520", "520"],
      ["Costs", "-210", "310"],
      ["Profit", "–", "310"],
    ]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="total"]')!.click();
    flushSync();
    expect(onHiddenSeriesChange).toHaveBeenCalledWith(["total"]);
  });
});

describe("FunnelChart", () => {
  it("centres a bar per stage, writes the shares between them, and tables both rates", async () => {
    const el = await render(FunnelChart as never, {
      label: "Sign-ups",
      data: [
        { stage: "Visited", people: 2_000 },
        { stage: "Signed up", people: 500 },
        { stage: "Paid", people: 100 },
      ],
      index: "stage",
      value: "people",
      valueLabel: "People",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--funnel")).toBe(true);
    expect(el.querySelectorAll(".chart__funnel-bar")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    expect([...el.querySelectorAll(".chart__value-label")].map((t) => t.textContent)).toEqual([
      "2,000",
      "500",
      "100",
    ]);
    expect([...el.querySelectorAll(".chart__funnel-rate")].map((t) => t.textContent)).toEqual([
      "25%",
      "20%",
    ]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Visited", "2,000", "–", "100%"],
      ["Signed up", "500", "25%", "25%"],
      ["Paid", "100", "20%", "5%"],
    ]);
  });
});

describe("RadarChart", () => {
  it("draws a polygon per series over a spoke per row, and tables both", async () => {
    const el = await render(RadarChart as never, {
      label: "Skills",
      data: [
        { skill: "Speed", a: 3, b: 5 },
        { skill: "Reach", a: 4, b: 2 },
        { skill: "Power", a: 5, b: 1 },
      ],
      index: "skill",
      series: [
        { key: "a", label: "Alpha" },
        { key: "b", label: "Beta" },
      ],
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--radar")).toBe(true);
    expect(el.querySelectorAll(".chart__radar-area")).toHaveLength(2);
    expect(el.querySelectorAll(".chart__radar-spoke")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(2);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Speed", "3", "5"],
      ["Reach", "4", "2"],
      ["Power", "5", "1"],
    ]);
  });
});

describe("RadialChart", () => {
  it("draws a bar per series in a sector per row, and tables both", async () => {
    const el = await render(RadialChart as never, {
      label: "Orders",
      data: [
        { hour: "00", web: 4, app: 2 },
        { hour: "06", web: 9, app: 5 },
        { hour: "12", web: 14, app: 11 },
      ],
      index: "hour",
      series: [
        { key: "web", label: "Web" },
        { key: "app", label: "App" },
      ],
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--radial")).toBe(true);
    expect(el.querySelectorAll(".chart__radial-sector")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__radial-bar")).toHaveLength(6);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(2);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["00", "4", "2"],
      ["06", "9", "5"],
      ["12", "14", "11"],
    ]);
  });
});

describe("GaugeChart", () => {
  it("draws a ring per row over its track, and tables value, maximum and share", async () => {
    const el = await render(GaugeChart as never, {
      label: "Goals",
      data: [
        { goal: "Orders", done: 412, target: 500 },
        { goal: "Tickets", done: 38, target: 45 },
        { goal: "Reviews", done: 9, target: 12 },
      ],
      index: "goal",
      value: "done",
      max: "target",
      shape: "ring",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--gauge")).toBe(true);
    expect(el.querySelectorAll(".chart__gauge-ring")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__gauge-track")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(3);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Orders", "412", "500", "82.4%"],
      ["Tickets", "38", "45", "84.4%"],
      ["Reviews", "9", "12", "75%"],
    ]);
  });
});

describe("DonutChart and Sparkline", () => {
  it("draws a slice per row", async () => {
    const el = await render(DonutChart as never, {
      label: "Visits",
      data: [
        { channel: "Direct", visits: 30 },
        { channel: "Search", visits: 70 },
      ],
      index: "channel",
      value: "visits",
      locale: "en-US",
    });
    expect(el.querySelectorAll('path[class*="-segment"]')).toHaveLength(2);
  });

  it("names the sparkline with its trend", async () => {
    const el = await render(Sparkline as never, {
      label: "Revenue",
      data: DATA,
      value: "revenue",
      locale: "en-US",
    });
    expect(el.querySelector(".sparkline")!.getAttribute("aria-label")).toBe(
      "Revenue, rising from 1,200 to 1,310 over 3 points",
    );
    expect(lineColours(el)).toEqual(["var(--color-chart-1)"]);
  });
});
