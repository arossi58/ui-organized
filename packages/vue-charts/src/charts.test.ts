// The Vue charts in jsdom. React's react-charts tests are the twin; the parity
// gate compares the two libraries' markup directly.
import { createApp, createSSRApp, h, nextTick, type App } from "vue";
import { renderToString } from "vue/server-renderer";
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

let host: HTMLElement;
let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  host?.remove();
});

async function render(component: unknown, props: Record<string, unknown>) {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp({ render: () => h(component as never, props) });
  app.mount(host);
  await nextTick();
  await new Promise((r) => setTimeout(r, 50));
  return host;
}
const lineColours = (el: Element) =>
  [...el.querySelectorAll('path[class*="-linePath"]')].map((p) => p.getAttribute("stroke"));

describe("server render", () => {
  it("renders the frame and the table, and leaves the plot empty for the client", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(LineChart, { label: "Revenue by month", data: DATA, index: "month", series: SERIES }),
      }),
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    const figure = doc.querySelector("figure.chart.chart--line")!;
    expect(figure.getAttribute("data-view")).toBe("chart");
    expect(figure.querySelector(".chart__plot")!.childElementCount).toBe(0);
    expect(figure.querySelector("figcaption")!.classList.contains("chart__sr")).toBe(false);
    expect(
      [...figure.querySelectorAll(".chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Revenue", "Refunds"]);
    expect(figure.querySelectorAll(".chart__table tbody tr")).toHaveLength(3);
  });
});

describe("legend", () => {
  it("hides a series on click, keeps the other's colour, and emits for v-model", async () => {
    const onUpdate = vi.fn();
    const el = await render(LineChart, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
      "onUpdate:hiddenSeries": onUpdate,
    });
    expect(lineColours(el)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="revenue"]')!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(onUpdate).toHaveBeenCalledWith(["revenue"]);
    expect(lineColours(el)).toEqual(["var(--color-chart-2)"]);
  });
});

describe("view", () => {
  it("toggles between the plot and the table", async () => {
    const onUpdate = vi.fn();
    const el = await render(BarChart, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
      "onUpdate:view": onUpdate,
    });
    el.querySelector<HTMLButtonElement>(".chart__view-toggle")!.click();
    await nextTick();
    expect(el.querySelector("figure")!.getAttribute("data-view")).toBe("table");
    expect(onUpdate).toHaveBeenCalledWith("table");
  });
});

describe("DotChart", () => {
  it("draws a row per category, a dot per value and nothing between them", async () => {
    const el = await render(DotChart, {
      label: "Revenue by month",
      data: DATA,
      index: "month",
      series: SERIES,
      locale: "en-US",
    });
    expect(el.querySelectorAll(".chart__dot-row")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__dot")).toHaveLength(6);
    expect(el.querySelectorAll(".chart__dot-stem, .chart__dot-connector")).toHaveLength(0);
    expect(el.querySelectorAll(".chart__key--point")).toHaveLength(2);
  });
});

describe("ComposedChart", () => {
  it("reads a line against the right axis, names it so in the legend, and writes it in its units", async () => {
    const el = await render(ComposedChart, {
      label: "Revenue and refunds",
      data: DATA,
      index: "month",
      series: [
        { key: "revenue", label: "Revenue", type: "bar" },
        { key: "refunds", label: "Refunds", type: "line", axis: "secondary" },
      ],
      secondaryValueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
      secondaryAxisLabel: "right",
      locale: "en-US",
    });
    expect(el.querySelector(".chart__axis-right")).not.toBeNull();
    expect([...el.querySelectorAll(".chart__legend-item")].map((b) => b.textContent)).toEqual([
      "Revenue",
      "Refunds (right)",
    ]);
    const cells = [...el.querySelectorAll(".chart__table tbody tr")][0]!.children;
    expect([...cells].map((c) => c.textContent)).toEqual(["Jan", "1,200", "$80"]);
  });
});

describe("ScatterChart", () => {
  it("draws a point per row and keys its groups with dots", async () => {
    const el = await render(ScatterChart, {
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

describe("WaterfallChart", () => {
  it("floats a bar per step, keys the kinds it has, and tables each step's change and total", async () => {
    const onUpdate = vi.fn();
    const el = await render(WaterfallChart, {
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
      "onUpdate:hiddenSeries": onUpdate,
    });
    expect(el.querySelector("figure")?.classList.contains("chart--waterfall")).toBe(true);
    expect(el.querySelectorAll(".chart__waterfall-step")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__waterfall-connector")).toHaveLength(2);
    // Left out, `valueLabels` stays on: Vue's boolean cast would turn it off.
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
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(["total"]);
  });
});

describe("FunnelChart", () => {
  it("centres a bar per stage, writes the shares between them, and tables both rates", async () => {
    const el = await render(FunnelChart, {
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
    // Left out, both label options stay on: Vue's boolean cast would turn them off.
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
    const el = await render(RadarChart, {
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
    const el = await render(RadialChart, {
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
    const el = await render(GaugeChart, {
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
    const el = await render(DonutChart, {
      label: "Visits",
      data: [
        { channel: "Direct", visits: 30 },
        { channel: "Search", visits: 70 },
      ],
      index: "channel",
      value: "visits",
    });
    expect(el.querySelectorAll('path[class*="-segment"]')).toHaveLength(2);
  });

  it("names the sparkline with its trend", async () => {
    const el = await render(Sparkline, {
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
