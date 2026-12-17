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
  AreaChart,
  BarChart,
  CandlestickChart,
  ComposedChart,
  DistributionChart,
  DonutChart,
  DotChart,
  FunnelChart,
  MapChart,
  GaugeChart,
  HistogramChart,
  GanttChart,
  HeatmapChart,
  LineChart,
  RadarChart,
  RadialChart,
  NetworkChart,
  SankeyChart,
  MarimekkoChart,
  ScatterChart,
  Sparkline,
  TreeChart,
  WaffleChart,
  SunburstChart,
  TreemapChart,
  WaterfallChart,
} from "./index.js";
import Chart from "./internal/Chart.vue";

// The Download buttons load this on click; the files themselves are charts-core's to test.
const downloadChart = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@ui-organized/charts-core/download", () => ({ downloadChart }));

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

describe("textSize", () => {
  const rootClass = async (component: unknown, props: Record<string, unknown>) => {
    const html = await renderToString(createSSRApp({ render: () => h(component as never, props) }));
    return new DOMParser().parseFromString(html, "text/html").querySelector("figure")!.className;
  };
  const line = { label: "Revenue", data: DATA, index: "month", series: SERIES };

  it("adds a class only for a size other than the default, through the XY charts' wrapper", async () => {
    expect(await rootClass(LineChart, line)).toBe("chart chart--line");
    expect(await rootClass(LineChart, { ...line, textSize: "md" })).toBe("chart chart--line");
    expect(await rootClass(BarChart, { ...line, textSize: "sm" })).toBe(
      "chart chart--bar chart--text-sm",
    );
    expect(await rootClass(AreaChart, { ...line, textSize: "lg" })).toBe(
      "chart chart--area chart--text-lg",
    );
  });

  it("leaves ScatterChart's own `size`, the field that sizes its bubbles, alone", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(ScatterChart, {
            label: "Spend and revenue",
            data: [{ spend: 1200, revenue: 4800, orders: 30 }],
            x: "spend",
            y: "revenue",
            size: "orders",
            textSize: "lg",
          }),
      }),
    );
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector("figure")!.className).toBe("chart chart--scatter chart--text-lg");
    expect(
      [...doc.querySelectorAll(".chart__table thead th")].map((th) => th.textContent?.trim()),
    ).toContain("orders");
  });
});

describe("exportable", () => {
  it("adds nothing unless asked", async () => {
    const el = await render(LineChart, {
      label: "Revenue",
      data: DATA,
      index: "month",
      series: SERIES,
    });
    expect(el.querySelector(".chart__export")).toBeNull();
  });

  it("puts a named Download group after the table toggle, and saves the figure on click", async () => {
    downloadChart.mockClear();
    const el = await render(LineChart, {
      label: "Revenue by month",
      data: DATA,
      index: "month",
      series: SERIES,
      exportable: true,
    });
    const group = el.querySelector(".chart__controls")!.lastElementChild!;
    expect(group.className).toBe("chart__export");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Download");
    expect(group.previousElementSibling!.className).toBe("chart__view-toggle");
    const [svg, png] = [...group.querySelectorAll("button")];
    expect([svg!.textContent, png!.textContent]).toEqual(["SVG", "PNG"]);
    svg!.click();
    await nextTick();
    await vi.waitFor(() => expect(downloadChart).toHaveBeenCalledTimes(1));
    png!.click();
    await vi.waitFor(() => expect(downloadChart).toHaveBeenCalledTimes(2));
    const figure = el.querySelector("figure");
    expect(downloadChart.mock.calls).toEqual([
      [figure, "svg", undefined],
      [figure, "png", undefined],
    ]);
  });

  it("takes a file name and translated labels, and shows with the table toggle off", async () => {
    downloadChart.mockClear();
    const el = await render(DonutChart, {
      label: "Visits",
      data: [{ channel: "Direct", visits: 3 }],
      index: "channel",
      value: "visits",
      tableToggle: false,
      exportable: true,
      exportFilename: "visits-q1",
      exportLabel: "Herunterladen",
      exportSvgLabel: "Als SVG",
      exportPngLabel: "Als PNG",
    });
    const group = el.querySelector(".chart__export")!;
    expect(group.getAttribute("aria-label")).toBe("Herunterladen");
    expect([...group.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Als SVG",
      "Als PNG",
    ]);
    group.querySelector("button")!.click();
    await vi.waitFor(() =>
      expect(downloadChart).toHaveBeenCalledWith(el.querySelector("figure"), "svg", "visits-q1"),
    );
    expect(el.querySelector("figure")!.hasAttribute("exportable")).toBe(false);
  });
});

describe("palette", () => {
  it("marks the figure for the brand palette, through the XY charts' wrapper and the others", async () => {
    const rootClass = async (component: unknown, props: Record<string, unknown>) => {
      const html = await renderToString(
        createSSRApp({ render: () => h(component as never, props) }),
      );
      return new DOMParser().parseFromString(html, "text/html").querySelector("figure")!.className;
    };
    const line = { label: "Revenue", data: DATA, index: "month", series: SERIES };
    expect(await rootClass(LineChart, { ...line, palette: "categorical" })).toBe(
      "chart chart--line",
    );
    expect(await rootClass(BarChart, { ...line, palette: "brand" })).toBe(
      "chart chart--bar chart--palette-brand",
    );
  });

  it("folds a branded donut past its fourth slice", async () => {
    const el = await render(DonutChart, {
      label: "Visits",
      data: ["Direct", "Search", "Social", "Email", "Referral", "Display"].map((channel, i) => ({
        channel,
        visits: 60 - i * 10,
      })),
      index: "channel",
      value: "visits",
      palette: "brand",
    });
    expect([...el.querySelectorAll(".chart__table tbody th")].map((th) => th.textContent)).toEqual([
      "Direct",
      "Search",
      "Social",
      "Other",
    ]);
  });
});

describe("zoom", () => {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({
    month,
    revenue: 1000 + i * 100,
    open: 10 + i,
    high: 14 + i,
    low: 8 + i,
    close: 12 + i,
  }));
  /** Until the zoom chunk is in and the plot drawn under the strip. */
  const zoomDrawn = async () => {
    for (let i = 0; i < 120 && !host.querySelector(".chart__zoom-view svg"); i++) {
      await new Promise((r) => setTimeout(r, 25));
    }
    expect(host.querySelector(".chart__zoom-view svg")).not.toBeNull();
  };
  const plot = () => host.querySelector<HTMLElement>(".chart__plot")!;
  const reset = () => host.querySelector<HTMLButtonElement>(".chart__zoom-reset");
  const settle = async () => {
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
  };
  const press = (key: string) =>
    host
      .querySelector(".chart__focus")!
      .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

  it("draws a range over a brush strip, keeps every row in the table, and resets", async () => {
    const onUpdate = vi.fn();
    await render(LineChart, {
      label: "Revenue",
      data: MONTHS,
      index: "month",
      series: SERIES.slice(0, 1),
      zoom: true,
      defaultZoomRange: { from: "Feb", to: "Apr" },
      "onUpdate:zoomRange": onUpdate,
    });
    await zoomDrawn();
    const figure = host.querySelector<HTMLElement>("figure")!;
    expect(figure.style.getPropertyValue("--chart-height")).toBe("288px");
    expect(plot().getAttribute("data-zoom-span")).toBe("1-3");
    expect(plot().querySelector(".chart__brush svg")).not.toBeNull();
    expect(host.querySelectorAll(".chart__table tbody tr")).toHaveLength(6);
    expect(host.querySelector('.chart__stage [id$="hint"]')!.textContent).toMatch(/Plus and minus/);
    expect(reset()!.textContent!.trim()).toBe("Reset zoom");
    expect(reset()!.type).toBe("button");
    reset()!.click();
    await settle();
    expect(onUpdate).toHaveBeenLastCalledWith(null);
    expect(reset()).toBeNull();
    expect(plot().getAttribute("data-zoom-span")).toBe("0-5");
    expect(document.activeElement?.className).toBe("chart__focus");
  });

  it("emits a range from the keys and draws only what a bound parent passes", async () => {
    const onUpdate = vi.fn();
    await render(LineChart, {
      label: "Revenue",
      data: MONTHS,
      index: "month",
      series: SERIES.slice(0, 1),
      zoom: true,
      zoomRange: null,
      "onUpdate:zoomRange": onUpdate,
      zoomResetLabel: "Show all",
    });
    await zoomDrawn();
    press("+");
    await settle();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]![0]).toMatchObject({ from: expect.any(String) });
    expect(plot().getAttribute("data-zoom-span")).toBe("0-5");
    expect(reset()).toBeNull();
  });

  it("zooms composed and candlestick charts, and never horizontal bars", async () => {
    const range = { from: "Mar", to: "May" };
    await render(ComposedChart, {
      label: "Revenue",
      data: MONTHS,
      index: "month",
      series: [{ key: "revenue", label: "Revenue", type: "bar" }],
      zoom: true,
      defaultZoomRange: range,
    });
    await zoomDrawn();
    expect(plot().getAttribute("data-zoom-span")).toBe("2-4");
    app?.unmount();
    host.remove();
    await render(CandlestickChart, {
      label: "Price",
      data: MONTHS,
      index: "month",
      zoom: true,
      defaultZoomRange: range,
    });
    await zoomDrawn();
    expect(plot().getAttribute("data-zoom-span")).toBe("2-4");
    app?.unmount();
    host.remove();
    await render(BarChart, {
      label: "Revenue",
      data: MONTHS,
      index: "month",
      series: SERIES.slice(0, 1),
      orientation: "horizontal",
      zoom: true,
      defaultZoomRange: range,
    });
    expect(plot().querySelector(".chart__brush")).toBeNull();
    expect(reset()).toBeNull();
    expect(
      host.querySelector<HTMLElement>("figure")!.style.getPropertyValue("--chart-height"),
    ).toBe("240px");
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

/** 60 points on a seeded walk, for a hexbin. */
const DENSE = Array.from({ length: 60 }, (_, i) => ({
  x: (i * 37) % 100,
  y: ((i * 53) % 61) + (i % 7),
  group: i % 2 ? "A" : "B",
}));

describe("ScatterChart hexbin", () => {
  it("counts points into hexagons, keys their scale, and tables each hexagon", async () => {
    const el = await render(ScatterChart, {
      label: "Points",
      data: DENSE,
      x: "x",
      y: "y",
      group: "group",
      variant: "hexbin",
      hexbinColumns: 4,
      countLabel: "Points",
      locale: "en-US",
    });
    const hexagons = el.querySelectorAll(".chart__hexagon");
    const rows = el.querySelectorAll(".chart__table tbody tr");
    expect(hexagons.length).toBeGreaterThan(3);
    expect(rows).toHaveLength(hexagons.length);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    expect(el.querySelector(".chart__scale-label")!.textContent).toBe("Points");
    expect(el.querySelectorAll(".chart__scale-step")).toHaveLength(7);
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

describe("CandlestickChart", () => {
  it("draws a candle per period, keys rises hollow and falls filled, and tables the four values", async () => {
    const onUpdate = vi.fn();
    const el = await render(CandlestickChart, {
      label: "Share price",
      data: [
        { day: "Mar 2", open: 100, high: 104, low: 99, close: 103 },
        { day: "Mar 3", open: 103, high: 105, low: 97, close: 98 },
        { day: "Mar 4", open: 98, high: null, low: 96, close: 99 },
      ],
      index: "day",
      locale: "en-US",
      "onUpdate:hiddenSeries": onUpdate,
    });
    expect(el.querySelector("figure")?.classList.contains("chart--candlestick")).toBe(true);
    expect(el.querySelectorAll(".chart__candle")).toHaveLength(2);
    const keys = [...el.querySelectorAll(".chart__legend-item")].map((b) => [
      b.textContent?.trim(),
      b.querySelector(".chart__key")?.className,
    ]);
    expect(keys).toEqual([
      ["Up", "chart__key chart__key--hollow"],
      ["Down", "chart__key chart__key--rect"],
    ]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Mar 2", "100", "104", "99", "103"],
      ["Mar 3", "103", "105", "97", "98"],
      ["Mar 4", "–", "–", "–", "–"],
    ]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="down"]')!.click();
    await nextTick();
    expect(onUpdate).toHaveBeenCalledWith(["down"]);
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

/** Minutes a ticket waited, by weekday: Monday has one long wait. */
const WAITS = [
  ...[12, 14, 15, 15, 16, 18, 19, 21, 22, 48].map((minutes) => ({ day: "Mon", minutes })),
  ...[8, 9, 11, 12, 12, 13, 15, 16].map((minutes) => ({ day: "Tue", minutes })),
];

describe("DistributionChart", () => {
  it("draws a box per group, dots each outlier, and tables each group's summary", async () => {
    const el = await render(DistributionChart, {
      label: "Ticket waits",
      data: WAITS,
      index: "day",
      indexLabel: "Day",
      value: "minutes",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--distribution")).toBe(true);
    expect(el.querySelectorAll(".chart__distribution-box")).toHaveLength(2);
    expect(el.querySelectorAll(".chart__distribution-outlier")).toHaveLength(1);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Mon", "10", "12", "15", "17", "20.5", "48", "1"],
      ["Tue", "8", "8", "10.5", "12", "13.5", "16", "0"],
    ]);
  });

  it("draws a dot per value as a beeswarm", async () => {
    const el = await render(DistributionChart, {
      label: "Ticket waits",
      data: WAITS,
      index: "day",
      value: "minutes",
      variant: "beeswarm",
      locale: "en-US",
    });
    expect(el.querySelectorAll(".chart__distribution-dot")).toHaveLength(WAITS.length);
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

/** Two boxes, by id, each named: the least a map needs. */
const BOXES = {
  type: "Topology",
  objects: {
    regions: {
      type: "GeometryCollection",
      geometries: [
        { type: "Polygon", id: "A", properties: { name: "Alpha" }, arcs: [[0]] },
        { type: "Polygon", id: "B", properties: { name: "Beta" }, arcs: [[1]] },
      ],
    },
  },
  arcs: [
    [
      [0, 0],
      [0, 10],
      [10, 10],
      [10, 0],
      [0, 0],
    ],
    [
      [10, 0],
      [10, 10],
      [20, 10],
      [20, 0],
      [10, 0],
    ],
  ],
};

describe("MapChart", () => {
  it("fills each area by its value and tables each row by its area's name", async () => {
    const el = await render(MapChart, {
      label: "Visits",
      topology: BOXES,
      data: [
        { region: "A", visits: 10 },
        { region: "B", visits: 40 },
      ],
      index: "region",
      value: "visits",
      valueLabel: "Visits",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--map")).toBe(true);
    const areas = [...el.querySelectorAll<SVGPathElement>(".chart__map-area")];
    expect(areas).toHaveLength(2);
    expect(areas[1]!.style.fill).toContain("--color-chart-seq-7,");
    // Left out, the graticule stays on: Vue's boolean cast would turn it off.
    expect(el.querySelectorAll(".chart__map-graticule")).toHaveLength(1);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    // Keyed by the scale instead: its steps, from the least value to the most.
    const scale = el.querySelector(".chart__controls > .chart__scale--sequential")!;
    expect(scale.querySelectorAll(".chart__scale-step")).toHaveLength(7);
    expect(
      [...scale.querySelectorAll(".chart__scale-low, .chart__scale-high")].map(
        (e) => e.textContent,
      ),
    ).toEqual(["10", "40"]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Alpha", "10"],
      ["Beta", "40"],
    ]);
  });
});

describe("HistogramChart", () => {
  const ORDERS = [5, 12, 14, 18, 23, 25, 27, 31, 33, 38, 44, 52].map((value, i) => ({
    value,
    channel: i % 2 ? "Store" : "Web",
  }));
  const rows = (el: Element) =>
    [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );

  it("stacks each group's counts in touching bins, tables them, and hides a group", async () => {
    const el = await render(HistogramChart, {
      label: "Order values",
      data: ORDERS,
      value: "value",
      valueLabel: "Order value",
      group: "channel",
      bins: { width: 10 },
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--histogram")).toBe(true);
    expect(el.querySelectorAll(".chart__histogram-bin")).toHaveLength(6);
    expect(el.querySelectorAll(".chart__histogram-bar")).toHaveLength(9);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(2);
    // Left out, `grid` stays on: Vue's boolean cast would turn it off.
    expect(el.querySelectorAll('.chart__plot [class*="-grid"] line').length).toBeGreaterThan(0);
    expect(rows(el)).toEqual([
      ["0–10", "1", "0"],
      ["10–20", "1", "2"],
      ["20–30", "2", "1"],
      ["30–40", "1", "2"],
      ["40–50", "1", "0"],
      ["50–60", "0", "1"],
    ]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Web"]')!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(el.querySelectorAll(".chart__histogram-bin")).toHaveLength(6);
    expect(el.querySelectorAll(".chart__histogram-bar")).toHaveLength(4);
    expect(rows(el)[1]).toEqual(["10–20", "2"]);
  });

  it("draws a density per group, and tables it at each bin's middle", async () => {
    const el = await render(HistogramChart, {
      label: "Order values",
      data: ORDERS,
      value: "value",
      group: "channel",
      variant: "density",
      bins: { width: 10 },
      locale: "en-US",
    });
    expect(el.querySelectorAll(".chart__histogram-area")).toHaveLength(2);
    expect(el.querySelectorAll(".chart__histogram-line")).toHaveLength(2);
    expect([...el.querySelectorAll(".chart__table tbody th")].map((th) => th.textContent)).toEqual([
      "5",
      "15",
      "25",
      "35",
      "45",
      "55",
    ]);
  });
});

describe("SankeyChart", () => {
  it("draws a node per name and a flow per row, and tables each flow", async () => {
    const el = await render(SankeyChart, {
      label: "Visits",
      data: [
        { from: "Search", to: "Product page", visits: 1_200 },
        { from: "Social", to: "Product page", visits: 300 },
        { from: "Product page", to: "Checkout", visits: 450 },
      ],
      source: "from",
      target: "to",
      value: "visits",
      sourceLabel: "From",
      targetLabel: "To",
      valueLabel: "Visits",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--sankey")).toBe(true);
    expect(el.querySelectorAll(".chart__sankey-node")).toHaveLength(4);
    expect(el.querySelectorAll(".chart__sankey-link")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    expect([...el.querySelectorAll(".chart__table thead th")].map((c) => c.textContent)).toEqual([
      "From",
      "To",
      "Visits",
    ]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Search", "Product page", "1,200"],
      ["Social", "Product page", "300"],
      ["Product page", "Checkout", "450"],
    ]);
  });
});

describe("TreeChart", () => {
  const TEAMS = [
    { team: "Design systems" },
    { team: "Platform", lead: "Design systems", people: 5 },
    { team: "Tokens", lead: "Platform", people: 3 },
    { team: "Docs", lead: "Design systems", people: 2 },
  ];

  it("draws a dot per node and a link per child, and tables the nodes depth first", async () => {
    const el = await render(TreeChart, {
      label: "Teams",
      data: TEAMS,
      index: "team",
      parent: "lead",
      value: "people",
      indexLabel: "Team",
      parentLabel: "Reports to",
      valueLabel: "People",
      locale: "en-US",
    });
    expect(el.querySelector("figure")?.classList.contains("chart--tree")).toBe(true);
    expect(el.querySelectorAll(".chart__tree-dot")).toHaveLength(4);
    expect(el.querySelectorAll(".chart__tree-link")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    expect([...el.querySelectorAll(".chart__table thead th")].map((c) => c.textContent)).toEqual([
      "Team",
      "Reports to",
      "Level",
      "People",
    ]);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Design systems", "–", "1", "7"],
      ["Platform", "Design systems", "2", "5"],
      ["Tokens", "Platform", "3", "3"],
      ["Docs", "Design systems", "2", "2"],
    ]);
  });

  it("draws an org chart's nodes as boxes", async () => {
    const el = await render(TreeChart, {
      label: "Teams",
      data: TEAMS,
      index: "team",
      parent: "lead",
      orientation: "vertical",
    });
    expect(el.querySelectorAll(".chart__tree-box")).toHaveLength(4);
    expect(el.querySelectorAll(".chart__tree-dot")).toHaveLength(0);
  });
});

describe("NetworkChart", () => {
  const PEOPLE = [
    { name: "Vinny", team: "Design" },
    { name: "Tony", team: "Engineering" },
    { name: "Carmela", team: "Engineering" },
    { name: "Paulie", team: "Docs" },
  ];
  const REVIEWS = [
    { from: "Vinny", to: "Tony", reviews: 12 },
    { from: "Tony", to: "Carmela", reviews: 4 },
    { from: "Carmela", to: "Paulie", reviews: 2 },
  ];

  it("draws a dot per node in its group's colour and a line per link, and tables the nodes", async () => {
    const onUpdate = vi.fn();
    const el = await render(NetworkChart, {
      label: "Reviews",
      data: PEOPLE,
      links: REVIEWS,
      index: "name",
      group: "team",
      source: "from",
      target: "to",
      value: "reviews",
      locale: "en-US",
      "onUpdate:hiddenSeries": onUpdate,
    });
    expect(el.querySelector("figure")?.classList.contains("chart--network")).toBe(true);
    const fills = [...el.querySelectorAll<SVGElement>(".chart__network-dot")].map(
      (d) => d.style.fill,
    );
    expect(fills).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    expect(el.querySelectorAll(".chart__network-link")).toHaveLength(3);
    const rows = [...el.querySelectorAll(".chart__table tbody tr")].map((tr) =>
      [...tr.children].map((c) => c.textContent),
    );
    expect(rows).toEqual([
      ["Vinny", "Design", "1", "Tony (12)"],
      ["Tony", "Engineering", "2", "Vinny (12), Carmela (4)"],
      ["Carmela", "Engineering", "2", "Tony (4), Paulie (2)"],
      ["Paulie", "Docs", "1", "Carmela (2)"],
    ]);
    el.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Docs"]')!.click();
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    expect(onUpdate).toHaveBeenCalledWith(["Docs"]);
    expect(el.querySelectorAll(".chart__network-dot")).toHaveLength(3);
    expect(el.querySelectorAll(".chart__network-link")).toHaveLength(2);
  });
});

describe("syncId", () => {
  const step = (figure: Element, key: string) =>
    figure
      .querySelector(".chart__focus")!
      .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const active = (figure: Element) => figure.querySelectorAll(".chart__mark--active").length;

  it("links the cursors of the charts that share it, and of no others", async () => {
    const candles = [
      { month: "Feb", open: 1, high: 4, low: 0, close: 3 },
      { month: "Mar", open: 3, high: 5, low: 2, close: 2 },
    ];
    host = document.createElement("div");
    document.body.appendChild(host);
    app = createApp({
      render: () => [
        h(LineChart, { label: "A", data: DATA, index: "month", series: SERIES, syncId: "m" }),
        h(BarChart, { label: "B", data: DATA, index: "month", series: SERIES, syncId: "m" }),
        h(CandlestickChart, { label: "C", data: candles, index: "month", syncId: "m" }),
        h(ComposedChart, {
          label: "D",
          data: DATA,
          index: "month",
          series: [{ key: "revenue", label: "Revenue", type: "bar" }],
          syncId: "m",
        }),
        h(BarChart, { label: "E", data: DATA, index: "month", series: SERIES }),
      ],
    });
    app.mount(host);
    await nextTick();
    await new Promise((r) => setTimeout(r, 50));
    const [line, bars, candle, composed, alone] = [...host.querySelectorAll("figure")];
    expect(line!.hasAttribute("syncid")).toBe(false);
    expect(line!.hasAttribute("sync-id")).toBe(false);
    step(line!, "ArrowRight");
    step(line!, "ArrowRight");
    expect(active(bars!)).toBe(1);
    expect(active(candle!)).toBe(1);
    expect(active(alone!)).toBe(0);
    expect(bars!.querySelector(".chart__live")!.textContent).toBe("");
    step(line!, "Escape");
    expect(active(bars!)).toBe(0);
    step(composed!, "End");
    expect(active(bars!)).toBe(1);
  });
});
