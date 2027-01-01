// @vitest-environment jsdom
/**
 * The locale every chart writes in: the one it is given, else en-US, never
 * the environment's (#396). A server and its readers have different default
 * locales, so text written in the default made server-rendered charts fail to
 * hydrate.
 *
 * Here the environment's default is German: every Intl formatter and
 * `toLocale*String` call is watched, and one given no locale writes German.
 * Each chart's model is built and its plot drawn and stepped through from the
 * keyboard, so the table, legend, scale, axis ticks, readouts and names are
 * all written. Each one has to ask for the chart's locale.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "./testing.js";
import { mountChart } from "./mount.js";
import type { ChartRenderer } from "./renderer.js";
import type { ChartModel } from "./models/model.js";
import { CHART_LOCALE, chartLocale, formatIndex, formatValue } from "./format.js";
import { candlestickChartModel } from "./models/candlestick.js";
import { composedChartModel } from "./models/composed.js";
import { distributionChartModel } from "./models/distribution.js";
import { donutChartModel } from "./models/donut.js";
import { dotChartModel } from "./models/dot.js";
import { funnelChartModel } from "./models/funnel.js";
import { ganttChartModel } from "./models/gantt.js";
import { gaugeChartModel } from "./models/gauge.js";
import { heatmapChartModel } from "./models/heatmap.js";
import { histogramChartModel } from "./models/histogram.js";
import { mapChartModel } from "./models/map.js";
import { marimekkoChartModel } from "./models/marimekko.js";
import { networkChartModel } from "./models/network.js";
import { radarChartModel } from "./models/radar.js";
import { radialChartModel } from "./models/radial.js";
import { sankeyChartModel } from "./models/sankey.js";
import { scatterChartModel } from "./models/scatter.js";
import { sparklineModel } from "./models/sparkline.js";
import { sunburstChartModel } from "./models/sunburst.js";
import { treeChartModel } from "./models/tree.js";
import { treemapChartModel } from "./models/treemap.js";
import { waffleChartModel } from "./models/waffle.js";
import { waterfallChartModel } from "./models/waterfall.js";
import { xyChartModel } from "./models/xy.js";
import { candlestickRenderer } from "./renderers/candlestick.js";
import { composedRenderer } from "./renderers/composed.js";
import { distributionRenderer } from "./renderers/distribution.js";
import { donutRenderer } from "./renderers/donut.js";
import { dotRenderer } from "./renderers/dot.js";
import { funnelRenderer } from "./renderers/funnel.js";
import { ganttRenderer } from "./renderers/gantt.js";
import { gaugeRenderer } from "./renderers/gauge.js";
import { heatmapRenderer } from "./renderers/heatmap.js";
import { histogramRenderer } from "./renderers/histogram.js";
import { mapRenderer } from "./renderers/map.js";
import { marimekkoRenderer } from "./renderers/marimekko.js";
import { networkRenderer } from "./renderers/network.js";
import { radarRenderer } from "./renderers/radar.js";
import { radialRenderer } from "./renderers/radial.js";
import { sankeyRenderer } from "./renderers/sankey.js";
import { scatterRenderer } from "./renderers/scatter.js";
import { sparklineRenderer } from "./renderers/sparkline.js";
import { sunburstRenderer } from "./renderers/sunburst.js";
import { treeRenderer } from "./renderers/tree.js";
import { treemapRenderer } from "./renderers/treemap.js";
import { waffleRenderer } from "./renderers/waffle.js";
import { waterfallRenderer } from "./renderers/waterfall.js";
import { xyRenderer } from "./renderers/xy.js";

/** The environment's own locale, as a German reader's browser has it. */
const ENVIRONMENT = "de-DE";

/** The locale each formatter was asked for, in order; `undefined` for none. */
let asked: unknown[] = [];

const real = {
  NumberFormat: Intl.NumberFormat,
  DateTimeFormat: Intl.DateTimeFormat,
  number: Number.prototype.toLocaleString,
  date: Date.prototype.toLocaleString,
  day: Date.prototype.toLocaleDateString,
  time: Date.prototype.toLocaleTimeString,
};

/** `args` with the environment's locale in place of none, as the engine would fill it in. */
const filled = (args: unknown[]) => [args[0] ?? ENVIRONMENT, ...args.slice(1)];

function watch<T extends object>(target: T): T {
  return new Proxy(target, {
    construct(t, args, newTarget) {
      asked.push(args[0]);
      return Reflect.construct(t as never, filled(args), newTarget) as object;
    },
    apply(t, self, args) {
      asked.push(args[0]);
      return Reflect.apply(t as never, self, filled(args)) as unknown;
    },
  });
}

function watchMethod(proto: object, name: string, original: (...args: unknown[]) => string) {
  Object.defineProperty(proto, name, {
    configurable: true,
    writable: true,
    value(this: unknown, ...args: unknown[]) {
      asked.push(args[0]);
      return original.apply(this, filled(args));
    },
  });
}

beforeAll(() => {
  installChartTestDom(window);
  Intl.NumberFormat = watch(real.NumberFormat);
  Intl.DateTimeFormat = watch(real.DateTimeFormat);
  watchMethod(Number.prototype, "toLocaleString", real.number as never);
  watchMethod(Date.prototype, "toLocaleString", real.date as never);
  watchMethod(Date.prototype, "toLocaleDateString", real.day as never);
  watchMethod(Date.prototype, "toLocaleTimeString", real.time as never);
});
afterAll(() => {
  Intl.NumberFormat = real.NumberFormat;
  Intl.DateTimeFormat = real.DateTimeFormat;
  Number.prototype.toLocaleString = real.number;
  Date.prototype.toLocaleString = real.date;
  Date.prototype.toLocaleDateString = real.day;
  Date.prototype.toLocaleTimeString = real.time;
});
afterEach(() => {
  document.body.replaceChildren();
  asked = [];
});

// ── Every chart ─────────────────────────────────────────────────────────────

const day = (d: number) => new Date(2026, 2, d);
const MONTHS = [
  { month: "Jan", revenue: 1200, refunds: 3400, rate: 0.031 },
  { month: "Feb", revenue: 1500, refunds: 2100, rate: 0.027 },
  { month: "Mar", revenue: 1100, refunds: 4600, rate: 0.044 },
];
const DAYS = [9, 10, 11].map((d) => ({ day: day(d), revenue: 1000 + d * 100, refunds: d * 150 }));
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
];
const TOPOLOGY = {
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
} as const;
const BUDGET = [
  { team: "Company" },
  { team: "Engineering", parent: "Company" },
  { team: "Platform", parent: "Engineering", spend: 4000 },
  { team: "Product", parent: "Engineering", spend: 3000 },
  { team: "Sales", parent: "Company", spend: 5000 },
];

interface Case {
  name: string;
  model: (locale: string | undefined) => ChartModel<unknown>;
  renderer: ChartRenderer<unknown>;
}

/** A case for one chart: its model's builder fed `input` and the locale, and its renderer. */
function chart<I, S>(
  name: string,
  build: (input: I, hidden: readonly string[]) => ChartModel<S>,
  renderer: ChartRenderer<S>,
  input: I,
): Case {
  return {
    name,
    model: (locale) => build({ ...input, locale } as I, []) as ChartModel<unknown>,
    renderer: renderer as ChartRenderer<unknown>,
  };
}

const CASES: Case[] = [
  ...(["line", "bar", "area"] as const).map((kind) =>
    chart(`${kind} over dates`, xyChartModel, xyRenderer, {
      kind,
      data: DAYS,
      index: "day",
      series: SERIES,
      references: [
        { label: "Target", value: 1500 },
        { label: "Launch", axis: "index", value: "2026-03-10" },
      ],
      height: 240,
    }),
  ),
  chart("bar by month", xyChartModel, xyRenderer, {
    kind: "bar",
    data: MONTHS,
    index: "month",
    series: SERIES,
    valueLabels: true,
    height: 240,
  }),
  chart("donut", donutChartModel, donutRenderer, {
    data: MONTHS,
    index: "month",
    value: "revenue",
    centerLabel: "Total",
    height: 240,
  }),
  chart("dot", dotChartModel, dotRenderer, {
    data: MONTHS,
    index: "month",
    series: SERIES,
    variant: "dumbbell",
    height: 240,
  }),
  chart("composed", composedChartModel, composedRenderer, {
    data: MONTHS,
    index: "month",
    series: [
      { key: "revenue", label: "Revenue", type: "bar" },
      { key: "rate", label: "Rate", type: "line", axis: "secondary" },
    ],
    secondaryValueFormat: { style: "percent", maximumFractionDigits: 1 },
    height: 240,
  }),
  ...(["points", "hexbin"] as const).map((variant) =>
    chart(`scatter ${variant}`, scatterChartModel, scatterRenderer, {
      data: DAYS,
      x: "day",
      y: "revenue",
      size: "refunds",
      variant,
      height: 240,
    }),
  ),
  chart("waterfall", waterfallChartModel, waterfallRenderer, {
    data: [
      { step: "Opening", cash: 1200, balance: true },
      { step: "Sales", cash: 8000 },
      { step: "Payroll", cash: -9500 },
      { step: "Closing", balance: true },
    ],
    index: "step",
    value: "cash",
    total: "balance",
    valueLabels: true,
    height: 240,
  }),
  chart("funnel", funnelChartModel, funnelRenderer, {
    data: [
      { stage: "Visited", people: 20_000 },
      { stage: "Signed up", people: 5_000 },
      { stage: "Paid", people: 1_250 },
    ],
    index: "stage",
    value: "people",
    valueLabels: true,
    conversionLabels: true,
    height: 240,
  }),
  chart("candlestick", candlestickChartModel, candlestickRenderer, {
    data: DAYS.map((row, i) => ({ day: row.day, o: 1000 + i, h: 1040 + i, l: 990, c: 1030 })),
    index: "day",
    open: "o",
    high: "h",
    low: "l",
    close: "c",
    height: 240,
  }),
  ...(["box", "violin", "ridgeline", "beeswarm"] as const).map((variant) =>
    chart(`distribution ${variant}`, distributionChartModel, distributionRenderer, {
      data: [1200, 1400, 1500, 1600, 4800, 900, 1100, 1300].map((minutes, i) => ({
        day: i < 4 ? "Mon" : "Tue",
        minutes,
      })),
      index: "day",
      value: "minutes",
      variant,
      height: 240,
    }),
  ),
  chart("map choropleth", mapChartModel, mapRenderer, {
    topology: TOPOLOGY,
    data: [
      { region: "A", visits: 1_200 },
      { region: "B", visits: 5_400 },
    ],
    index: "region",
    value: "visits",
    height: 240,
  }),
  chart("map vectors", mapChartModel, mapRenderer, {
    topology: TOPOLOGY,
    variant: "vectors",
    data: [
      { place: "North", lon: 5, lat: 5, speed: 1_200, heading: 45.5 },
      { place: "South", lon: 15, lat: 5, speed: 2_400, heading: 180.25 },
    ],
    index: "place",
    value: "speed",
    direction: "heading",
    height: 240,
  }),
  chart("radar", radarChartModel, radarRenderer, {
    data: MONTHS,
    index: "month",
    series: SERIES,
    height: 240,
  }),
  chart("radial", radialChartModel, radialRenderer, {
    data: MONTHS,
    index: "month",
    series: SERIES,
    height: 240,
  }),
  chart("gauge", gaugeChartModel, gaugeRenderer, {
    data: [
      { goal: "Orders", done: 4120, target: 5000 },
      { goal: "Tickets", done: 380, target: 450 },
    ],
    index: "goal",
    value: "done",
    max: "target",
    shape: "ring",
    height: 240,
  }),
  ...(["histogram", "density", "ecdf"] as const).map((variant) =>
    chart(`histogram ${variant}`, histogramChartModel, histogramRenderer, {
      data: [1200, 1350, 2100, 2250, 2400, 3900].map((value) => ({ value })),
      value: "value",
      variant,
      height: 240,
    }),
  ),
  chart("sankey", sankeyChartModel, sankeyRenderer, {
    data: [
      { from: "Search", to: "Product", visits: 1_200 },
      { from: "Social", to: "Product", visits: 3_000 },
      { from: "Product", to: "Checkout", visits: 4_500 },
    ],
    source: "from",
    target: "to",
    value: "visits",
    height: 240,
  }),
  chart("tree", treeChartModel, treeRenderer, {
    data: BUDGET,
    index: "team",
    parent: "parent",
    value: "spend",
    height: 240,
  }),
  chart("network", networkChartModel, networkRenderer, {
    data: [
      { name: "Vinny", team: "Design" },
      { name: "Tony", team: "Engineering" },
      { name: "Carmela", team: "Engineering" },
    ],
    links: [
      { from: "Vinny", to: "Tony", reviews: 1_200 },
      { from: "Tony", to: "Carmela", reviews: 4_000 },
    ],
    index: "name",
    group: "team",
    source: "from",
    target: "to",
    value: "reviews",
    height: 240,
  }),
  chart("gantt", ganttChartModel, ganttRenderer, {
    data: [
      { task: "Research", start: day(2), end: day(6) },
      { task: "Build", start: day(9), end: day(23) },
    ],
    index: "task",
    start: "start",
    end: "end",
    references: [{ label: "Launch", value: "2026-03-20" }],
    height: 240,
  }),
  chart("heatmap", heatmapChartModel, heatmapRenderer, {
    data: [
      { day: "Mon", slot: "Morning", visits: 1_200 },
      { day: "Mon", slot: "Evening", visits: 4_000 },
      { day: "Tue", slot: "Morning", visits: 8_000 },
      { day: "Tue", slot: "Evening", visits: 2_500 },
    ],
    x: "slot",
    y: "day",
    value: "visits",
    height: 240,
  }),
  chart("waffle", waffleChartModel, waffleRenderer, {
    data: [
      { plan: "Annual", members: 6_000 },
      { plan: "Monthly", members: 3_000 },
      { plan: "Trial", members: 1_000 },
    ],
    index: "plan",
    value: "members",
    height: 240,
  }),
  chart("treemap", treemapChartModel, treemapRenderer, {
    data: BUDGET,
    index: "team",
    value: "spend",
    height: 240,
  }),
  chart("sunburst", sunburstChartModel, sunburstRenderer, {
    data: BUDGET,
    index: "team",
    value: "spend",
    height: 240,
  }),
  chart("marimekko", marimekkoChartModel, marimekkoRenderer, {
    data: [
      { channel: "Online", gardens: 6_000, pods: 4_000 },
      { channel: "Retail", gardens: 5_000, pods: 1_500 },
    ],
    index: "channel",
    series: [
      { key: "gardens", label: "Gardens" },
      { key: "pods", label: "Seed pods" },
    ],
    height: 240,
  }),
];

/** The frame's stage, as an adapter renders it, with a legend of `keys`. */
function stage() {
  const figure = document.body.appendChild(document.createElement("figure"));
  const root = figure.appendChild(document.createElement("div"));
  root.className = "chart__stage";
  const plot = root.appendChild(document.createElement("div"));
  plot.className = "chart__plot";
  plot.style.width = "480px";
  const surface = root.appendChild(document.createElement("div"));
  surface.className = "chart__focus";
  surface.tabIndex = 0;
  const live = root.appendChild(document.createElement("div"));
  live.className = "chart__live";
  const press = (key: string) =>
    surface.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  return { plot, live, press };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

/** Builds a chart's model, draws it and steps through it, and gives back every locale asked for. */
async function localesOf(c: Case, locale: string | undefined): Promise<Set<unknown>> {
  asked = [];
  const model = c.model(locale);
  const { plot, live, press } = stage();
  const mounted = mountChart(plot, model.spec, c.renderer);
  await settle();
  for (const key of ["ArrowRight", "ArrowRight", "End", "ArrowDown", "Enter"]) press(key);
  // The readouts were written: a chart with none to step through says nothing.
  if (model.readouts) expect(live.textContent, c.name).not.toBe("");
  mounted.destroy();
  return new Set(asked);
}

describe("every chart's text", () => {
  it.each(CASES.map((c) => [c.name, c] as const))(
    "%s is in en-US when given no locale",
    async (_, c) => {
      const locales = await localesOf(c, undefined);
      expect(locales.size, "nothing was written").toBeGreaterThan(0);
      expect([...locales]).toEqual([CHART_LOCALE]);
    },
  );

  it.each(CASES.map((c) => [c.name, c] as const))(
    "%s is in the locale it is given",
    async (_, c) => {
      expect([...(await localesOf(c, "fr-FR"))]).toEqual(["fr-FR"]);
    },
  );

  it("a sparkline's name is in en-US when given no locale, else in its own", async () => {
    const input = {
      label: "Revenue",
      data: MONTHS,
      value: "revenue",
      height: 32,
    };
    asked = [];
    expect(sparklineModel(input).name).toContain("1,200");
    const { plot } = stage();
    mountChart(plot, sparklineModel(input).spec, sparklineRenderer).destroy();
    expect([...new Set(asked)]).toEqual([CHART_LOCALE]);
    asked = [];
    expect(sparklineModel({ ...input, locale: "de-DE" }).name).toContain("1.200");
    expect([...new Set(asked)]).toEqual(["de-DE"]);
  });
});

describe("chartLocale", () => {
  it("is the locale given, else en-US, whatever the environment's", () => {
    expect(chartLocale("de-DE")).toBe("de-DE");
    expect(chartLocale(undefined)).toBe("en-US");
    expect(chartLocale("")).toBe("en-US");
  });

  it("writes numbers and dates as en-US does, in a German environment", () => {
    expect(formatValue(1234.5)).toBe("1,234.5");
    expect(formatIndex(day(10), "date")).toBe("Mar 10, 2026");
    expect(formatValue(1234.5, undefined, "de-DE")).toBe("1.234,5");
  });
});
