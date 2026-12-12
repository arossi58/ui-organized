// The Vue charts in jsdom. React's react-charts tests are the twin; the parity
// gate compares the two libraries' markup directly.
import { createApp, createSSRApp, h, nextTick, type App } from "vue";
import { renderToString } from "vue/server-renderer";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import {
  funnelChartModel,
  funnelRenderer,
  scaleLegend,
  type ChartModelBuilder,
  type FunnelChartInput,
  type FunnelChartSpec,
} from "@ui-organized/charts-core";
import {
  BarChart,
  ComposedChart,
  DonutChart,
  DotChart,
  FunnelChart,
  GanttChart,
  HeatmapChart,
  LineChart,
  ScatterChart,
  Sparkline,
  WaffleChart,
  WaterfallChart,
} from "./index.js";
import Chart from "./internal/Chart.vue";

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

describe("scale legend", () => {
  // No chart ships one yet, so a funnel's model is given a diverging scale.
  const withScale: ChartModelBuilder<FunnelChartInput, FunnelChartSpec> = (input, hidden) => ({
    ...funnelChartModel(input, hidden),
    scale: scaleLegend("diverging", "Change", [-40, 40], (v) => `${v}%`),
  });
  const STAGES = [
    { stage: "Visited", people: 100 },
    { stage: "Paid", people: 40 },
  ];

  it("shows the scale where the legend goes: its label and ends as text, its ramp hidden", async () => {
    const el = await render(Chart as never, {
      kind: "funnel",
      build: withScale,
      renderer: funnelRenderer,
      input: { data: STAGES, index: "stage", value: "people", height: 240 },
      label: "Change",
    });
    const scale = el.querySelector(".chart__controls > .chart__scale")!;
    expect(scale.className).toBe("chart__scale chart__scale--diverging");
    expect(scale.querySelector(".chart__scale-label")!.textContent).toBe("Change");
    const ends = scale.querySelectorAll(
      ".chart__scale-low, .chart__scale-middle, .chart__scale-high",
    );
    expect([...ends].map((e) => e.textContent)).toEqual(["-40%", "0%", "40%"]);
    const ramp = scale.querySelector(".chart__scale-ramp")!;
    expect(ramp.getAttribute("aria-hidden")).toBe("true");
    const steps = [...ramp.querySelectorAll<HTMLElement>(".chart__scale-step")];
    expect(steps.map((s) => s.style.getPropertyValue("--chart-key-color"))).toEqual(
      scaleLegend("diverging", "", [0, 1], String).colors,
    );
  });

  it("is absent from a chart without one", async () => {
    const el = await render(LineChart as never, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
    });
    expect(el.querySelector(".chart__scale")).toBeNull();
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

describe("HeatmapChart", () => {
  const VISITS = [
    { day: "Mon", slot: "Morning", visits: 0 },
    { day: "Mon", slot: "Evening", visits: 70 },
    { day: "Tue", slot: "Morning", visits: 35 },
    { day: "Wed", slot: "Morning", visits: null },
    { day: "Wed", slot: "Evening", visits: 69 },
  ];

  it("shades a cell per pair, keys its scale, and tables the grid as a matrix", async () => {
    const el = await render(HeatmapChart as never, {
      label: "Visits by day",
      data: VISITS,
      x: "slot",
      y: "day",
      value: "visits",
      yLabel: "Day",
      valueLabel: "Visits",
      locale: "en-US",
    });
    const figure = el.querySelector("figure.chart.chart--heatmap")!;
    expect(figure.querySelectorAll(".chart__cell")).toHaveLength(6);
    expect(figure.querySelectorAll(".chart__cell-fill--empty")).toHaveLength(2);
    expect(figure.querySelector(".chart__legend")).toBeNull();
    const scale = figure.querySelector(".chart__controls > .chart__scale--sequential")!;
    expect(scale.querySelector(".chart__scale-label")!.textContent).toBe("Visits");
    expect(scale.querySelectorAll(".chart__scale-step")).toHaveLength(7);
    expect(
      [...scale.querySelectorAll(".chart__scale-low, .chart__scale-high")].map(
        (e) => e.textContent,
      ),
    ).toEqual(["0", "70"]);
    expect(
      [...figure.querySelectorAll(".chart__table thead th")].map((th) => th.textContent?.trim()),
    ).toEqual(["Day", "Morning", "Evening"]);
    const rows = [...figure.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent?.trim()),
    );
    expect(rows).toEqual([
      ["Mon", "0", "70"],
      ["Tue", "35", "–"],
      ["Wed", "–", "69"],
    ]);
  });
});

describe("WaffleChart", () => {
  const PLANS = [
    { plan: "Annual", members: 1 },
    { plan: "Monthly", members: 1 },
    { plan: "Trial", members: 1 },
  ];

  it("shares a hundred squares among the parts, legends them, and tables each share", async () => {
    const el = await render(WaffleChart as never, {
      label: "Members by plan",
      data: PLANS,
      index: "plan",
      value: "members",
      locale: "en-US",
    });
    const figure = el.querySelector("figure.chart.chart--waffle")!;
    const squares = [...figure.querySelectorAll(".chart__waffle-cell .chart__cell-fill")];
    expect(squares).toHaveLength(100);
    // A third each: the spare square goes to the first part.
    const counts = new Map<string | null, number>();
    for (const s of squares) {
      const fill = s.getAttribute("fill");
      counts.set(fill, (counts.get(fill) ?? 0) + 1);
    }
    expect([...counts.values()]).toEqual([34, 33, 33]);
    expect(figure.querySelectorAll(".chart__legend-item")).toHaveLength(3);
    expect(figure.querySelector(".chart__scale")).toBeNull();
    const rows = [...figure.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent?.trim()),
    );
    expect(rows).toEqual([
      ["Annual", "1", "33.3%"],
      ["Monthly", "1", "33.3%"],
      ["Trial", "1", "33.3%"],
    ]);
  });

  it("leaves the rest of a total unfilled", async () => {
    const el = await render(WaffleChart as never, {
      label: "Renewals",
      data: [{ plan: "Renewed", members: 73 }],
      index: "plan",
      value: "members",
      total: 100,
      locale: "en-US",
    });
    expect(el.querySelectorAll(".chart__cell-fill--empty")).toHaveLength(27);
    expect(el.querySelector(".chart__legend")).toBeNull();
  });
});

describe("GanttChart", () => {
  const day = (d: number) => new Date(2026, 2, d).getTime();
  const PLAN = [
    { task: "Research", start: day(2), end: day(6), team: "Design" },
    { task: "Build", start: day(9), end: day(23), team: "Engineering" },
    { task: "Launch", start: day(27), end: day(27), team: "Marketing" },
  ];

  it("draws a bar per task, legends the groups, and tables each task's times", async () => {
    const onUpdate = vi.fn();
    const el = await render(GanttChart, {
      label: "Release plan",
      data: PLAN,
      index: "task",
      start: "start",
      end: "end",
      group: "team",
      references: [{ label: "Today", value: day(12) }],
      locale: "en-US",
      "onUpdate:hiddenSeries": onUpdate,
    });
    const figure = el.querySelector("figure.chart.chart--gantt")!;
    expect(figure.querySelectorAll(".chart__gantt-bar")).toHaveLength(3);
    expect(figure.querySelectorAll(".chart__legend-item")).toHaveLength(3);
    const rows = [...figure.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent?.trim()),
    );
    expect(rows).toEqual([
      ["Research", "Design", "Mar 2, 2026", "Mar 6, 2026", "4 days"],
      ["Build", "Engineering", "Mar 9, 2026", "Mar 23, 2026", "14 days"],
      ["Launch", "Marketing", "Mar 27, 2026", "Mar 27, 2026", "0 days"],
    ]);
    // Gridlines are on unless turned off: an absent boolean prop is not false.
    expect(figure.querySelectorAll('[class*="-grid"] line').length).toBeGreaterThan(0);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Design"]')!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(onUpdate).toHaveBeenCalledWith(["Design"]);
    const bars = [...figure.querySelectorAll<SVGGElement>(".chart__gantt-bar")];
    expect(bars.map((b) => b.style.display)).toEqual(["none", "", ""]);
  });

  it("grows its plot to give every task a row", async () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      task: `Task ${i + 1}`,
      start: day(1 + i),
      end: day(3 + i),
    }));
    const el = await render(GanttChart, {
      label: "Sprint",
      data: many,
      index: "task",
      start: "start",
      end: "end",
    });
    const figure = el.querySelector<HTMLElement>("figure.chart")!;
    expect(figure.style.getPropertyValue("--chart-height")).toBe("352px");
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
