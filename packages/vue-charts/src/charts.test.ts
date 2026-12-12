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
  LineChart,
  MarimekkoChart,
  ScatterChart,
  Sparkline,
  SunburstChart,
  TreemapChart,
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

describe("TreemapChart", () => {
  it("tiles each leaf in its branch's colour, tables every node, and hides a branch", async () => {
    const el = await render(TreemapChart, {
      label: "Spend by team",
      data: [
        { team: "Engineering" },
        { team: "Platform", parent: "Engineering", spend: 40 },
        { team: "Product", parent: "Engineering", spend: 30 },
        { team: "Sales", spend: 30 },
      ],
      index: "team",
      value: "spend",
      valueLabel: "Spend",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--treemap")).toBe(true);
    expect(el.querySelectorAll(".chart__treemap-tile")).toHaveLength(3);
    const legend = [...el.querySelectorAll<HTMLButtonElement>(".chart__legend-item")];
    expect(legend.map((b) => b.textContent?.trim())).toEqual(["Engineering", "Sales"]);
    const rows = () =>
      [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      );
    expect(rows()).toEqual([
      ["Engineering", "–", "70", "–", "70%"],
      ["Platform", "Engineering", "40", "57.1%", "40%"],
      ["Product", "Engineering", "30", "42.9%", "30%"],
      ["Sales", "–", "30", "–", "30%"],
    ]);
    legend[1]!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.querySelectorAll(".chart__treemap-tile")).toHaveLength(2);
    expect(rows().map((r) => r[4])).toEqual(["100%", "57.1%", "42.9%"]);
  });
});

describe("SunburstChart", () => {
  it("draws an arc per node in its branch's colour, tables every node, and hides a branch", async () => {
    const el = await render(SunburstChart, {
      label: "Spend by team",
      data: [
        { team: "Engineering" },
        { team: "Platform", parent: "Engineering", spend: 40 },
        { team: "Product", parent: "Engineering", spend: 30 },
        { team: "Sales", spend: 30 },
      ],
      index: "team",
      value: "spend",
      valueLabel: "Spend",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--sunburst")).toBe(true);
    expect(el.querySelectorAll(".chart__sunburst-arc")).toHaveLength(4);
    const legend = [...el.querySelectorAll<HTMLButtonElement>(".chart__legend-item")];
    expect(legend.map((b) => b.textContent?.trim())).toEqual(["Engineering", "Sales"]);
    const rows = () =>
      [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      );
    expect(rows()).toEqual([
      ["Engineering", "–", "70", "–", "70%"],
      ["Platform", "Engineering", "40", "57.1%", "40%"],
      ["Product", "Engineering", "30", "42.9%", "30%"],
      ["Sales", "–", "30", "–", "30%"],
    ]);
    legend[1]!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.querySelectorAll(".chart__sunburst-arc")).toHaveLength(3);
    expect(rows().map((r) => r[4])).toEqual(["100%", "57.1%", "42.9%"]);
  });
});

describe("MarimekkoChart", () => {
  it("draws a cell per series in each column, tables every cell, and hides a series", async () => {
    const el = await render(MarimekkoChart, {
      label: "Revenue by channel",
      data: [
        { channel: "Online", gardens: 60, pods: 40 },
        { channel: "Retail", gardens: 50, pods: 0 },
      ],
      index: "channel",
      series: [
        { key: "gardens", label: "Gardens" },
        { key: "pods", label: "Seed pods" },
      ],
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--marimekko")).toBe(true);
    expect(el.querySelectorAll(".chart__marimekko-cell")).toHaveLength(3);
    const legend = [...el.querySelectorAll<HTMLButtonElement>(".chart__legend-item")];
    expect(legend.map((b) => b.textContent?.trim())).toEqual(["Gardens", "Seed pods"]);
    const rows = () =>
      [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      );
    expect(rows()).toEqual([
      ["Online", "Gardens", "60", "60%", "40%"],
      ["Online", "Seed pods", "40", "40%", "26.7%"],
      ["Retail", "Gardens", "50", "100%", "33.3%"],
      ["Retail", "Seed pods", "0", "0%", "0%"],
    ]);
    legend[0]!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.querySelectorAll(".chart__marimekko-cell")).toHaveLength(1);
    expect(rows().map((r) => r[4])).toEqual(["100%", "0%"]);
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
