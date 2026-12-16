/**
 * The chart models, which every adapter renders from.
 *
 * Each adapter's own suite checks that its frame shows what a model holds;
 * these check what the models hold, once for all four.
 */
import { describe, expect, it } from "vitest";
import { candlestickChartModel, type CandlestickChartInput } from "./candlestick.js";
import { scaleLegend } from "../scales.js";
import { composedChartModel, type ComposedChartInput } from "./composed.js";
import { distributionChartModel, type DistributionChartInput } from "./distribution.js";
import { donutChartModel } from "./donut.js";
import { divColorVar, seqColorVar } from "../scales.js";
import { dotChartModel, type DotChartInput } from "./dot.js";
import { funnelChartModel, type FunnelChartInput } from "./funnel.js";
import { mapChartModel, type MapChartInput } from "./map.js";
import { gaugeChartModel, type GaugeChartInput } from "./gauge.js";
import { radarChartModel, type RadarChartInput } from "./radar.js";
import { radialChartModel, type RadialChartInput } from "./radial.js";
import { histogramChartModel, type HistogramChartInput } from "./histogram.js";
import { networkChartModel, type NetworkChartInput } from "./network.js";
import { sankeyChartModel, type SankeyChartInput } from "./sankey.js";
import { ganttChartModel, GANTT_ROW_HEIGHT, type GanttChartInput } from "./gantt.js";
import { heatmapChartModel, type HeatmapChartInput } from "./heatmap.js";
import { marimekkoChartModel, type MarimekkoChartInput } from "./marimekko.js";
import { scatterChartModel, type ScatterChartInput } from "./scatter.js";
import { sparklineModel } from "./sparkline.js";
import { treeChartModel, type TreeChartInput } from "./tree.js";
import { waffleChartModel, type WaffleChartInput } from "./waffle.js";
import { treemapChartModel, type TreemapChartInput } from "./treemap.js";
import { sunburstChartModel } from "./sunburst.js";
import { waterfallChartModel, type WaterfallChartInput } from "./waterfall.js";
import { xyChartModel, type XYChartInput } from "./xy.js";

const DATA = [
  { month: "Jan", revenue: 12, refunds: 3 },
  { month: "Feb", revenue: 15, refunds: 2 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
];
const LINE: XYChartInput = {
  kind: "line",
  data: DATA,
  index: "month",
  series: SERIES,
  height: 240,
};

describe("xyChartModel", () => {
  it("keys a diverging bar chart's legend from the diverging scale, hidden series included", () => {
    const five = ["sd", "d", "n", "a", "sa"].map((key) => ({ key, label: key }));
    const model = xyChartModel({ ...LINE, kind: "bar", series: five, layout: "diverging" }, ["sd"]);
    expect(model.legendItems?.map((i) => /--color-chart-div-(\d)/.exec(i.colorVar)?.[1])).toEqual([
      "1",
      "3",
      "5",
      "7",
      "9",
    ]);
    expect(model.legendItems?.[0]?.hidden).toBe(true);
    // Any other layout keeps the series' slots.
    expect(
      xyChartModel({ ...LINE, kind: "bar", series: five }, []).legendItems?.[0]?.colorVar,
    ).toBe("var(--color-chart-1)");
  });

  it("keys stacked areas with a square, as solid bands, and overlapping ones with a line", () => {
    for (const layout of ["stacked", "expanded", "stream"] as const) {
      const model = xyChartModel({ ...LINE, kind: "area", layout }, []);
      expect(model.legendItems?.map((i) => i.shape)).toEqual(["rect", "rect"]);
      expect(model.spec.layout).toBe(layout);
    }
    expect(xyChartModel({ ...LINE, kind: "area" }, []).legendItems?.[0]?.shape).toBe("line");
  });

  it("hands value labels to the plot", () => {
    expect(xyChartModel({ ...LINE, kind: "bar", valueLabels: true }, []).spec.valueLabels).toBe(
      true,
    );
  });

  it("lists the references under the table and hands them to the plot", () => {
    const references = [{ label: "Target", value: 14 }];
    const model = xyChartModel({ ...LINE, references }, []);
    expect(model.spec.references).toBe(references);
    expect(model.table.footnotes).toEqual([{ key: "0", header: "Target", text: "14" }]);
    expect(xyChartModel(LINE, []).table.footnotes).toEqual([]);
  });

  it("builds the spec the plot draws, with the hidden keys in it", () => {
    const { spec } = xyChartModel({ ...LINE, curve: "step", indexLabel: "Month" }, ["refunds"]);
    expect(spec).toMatchObject({
      kind: "line",
      index: "month",
      curve: "step",
      hidden: ["refunds"],
    });
    // Table and legend options are the frame's, not the plot's.
    expect(spec).not.toHaveProperty("indexLabel");
    expect(spec).not.toHaveProperty("legend");
  });

  it("drops a hidden series from the table and marks it in the legend", () => {
    const model = xyChartModel({ ...LINE, indexLabel: "Month" }, ["refunds"]);
    expect(model.table.indexLabel).toBe("Month");
    expect(model.table.columns.map((c) => c.key)).toEqual(["revenue"]);
    expect(model.legendItems?.map((i) => [i.key, i.hidden, i.locked])).toEqual([
      ["revenue", false, true],
      ["refunds", true, false],
    ]);
  });

  it("shows a legend for two series by default, and none for one", () => {
    expect(xyChartModel(LINE, []).legendItems).toHaveLength(2);
    expect(xyChartModel({ ...LINE, series: SERIES.slice(0, 1) }, []).legendItems).toBeNull();
    expect(xyChartModel({ ...LINE, legend: false }, []).legendItems).toBeNull();
  });

  it("toggles a series, but never hides the last one shown", () => {
    expect(xyChartModel(LINE, []).nextHidden("refunds")).toEqual(["refunds"]);
    expect(xyChartModel(LINE, ["refunds"]).nextHidden("refunds")).toEqual([]);
    expect(xyChartModel(LINE, ["refunds"]).nextHidden("revenue")).toBeNull();
  });

  it("is empty with no rows, and keeps its height", () => {
    const model = xyChartModel({ ...LINE, data: [], height: 180 }, []);
    expect(model.isEmpty).toBe(true);
    expect(model.height).toBe(180);
  });
});

describe("donutChartModel", () => {
  const CHANNELS = [
    { channel: "Direct", visits: 30 },
    { channel: "Search", visits: 50 },
  ];
  const DONUT = { data: CHANNELS, index: "channel", value: "visits", height: 240 };

  it("builds a donut spec with the default Other label", () => {
    expect(donutChartModel(DONUT, []).spec).toMatchObject({ kind: "donut", otherLabel: "Other" });
  });

  it("hands a pie's or a half donut's shape to the plot, and keeps the same table", () => {
    const pie = donutChartModel({ ...DONUT, shape: "pie", angle: "half" }, []);
    expect(pie.spec).toMatchObject({ shape: "pie", angle: "half" });
    expect(pie.table).toEqual(donutChartModel(DONUT, []).table);
  });

  it("labels the table's columns from the fields unless told otherwise", () => {
    const table = donutChartModel({ ...DONUT, valueLabel: "Visits" }, []).table;
    expect(table.indexLabel).toBe("channel");
    expect(table.columns[0]?.label).toBe("Visits");
  });

  it("never hides the last slice shown", () => {
    expect(donutChartModel(DONUT, []).nextHidden("Search")).toEqual(["Search"]);
    expect(donutChartModel(DONUT, ["Search"]).nextHidden("Direct")).toBeNull();
    expect(donutChartModel(DONUT, ["Search"]).nextHidden("Search")).toEqual([]);
  });
});

describe("sparklineModel", () => {
  it("names the line with its trend, or with the trend it is given", () => {
    const input = { label: "Revenue", data: DATA, value: "revenue", height: 32 };
    expect(sparklineModel(input).name).toMatch(/^Revenue, rising from 12 to 15/);
    expect(sparklineModel({ ...input, trendLabel: "up 25%" }).name).toBe("Revenue, up 25%");
    expect(sparklineModel(input).spec).toMatchObject({ kind: "sparkline", value: "revenue" });
  });
});

describe("scatterChartModel", () => {
  const POINTS = [
    { name: "Spring sale", channel: "Search", spend: 1200, revenue: 4800, orders: 160 },
    { name: "Seed swap", channel: "Social", spend: 400, revenue: 900, orders: 40 },
    { name: "Gift cards", channel: "Social", spend: 900, revenue: null, orders: 10 },
  ];
  const SCATTER: ScatterChartInput = {
    data: POINTS,
    x: "spend",
    y: "revenue",
    height: 240,
    locale: "en-US",
  };

  it("heads each row with its x when points have no names, and keeps rows the plot cannot draw", () => {
    const table = scatterChartModel(SCATTER, []).table;
    expect(table.indexLabel).toBe("spend");
    expect(table.columns).toEqual([{ key: "revenue", label: "revenue" }]);
    expect(table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["1,200", "4,800"],
      ["400", "900"],
      ["900", "–"],
    ]);
  });

  it("heads each row with its name, then lists x, y, the size and the group", () => {
    const table = scatterChartModel(
      {
        ...SCATTER,
        index: "name",
        indexLabel: "Campaign",
        size: "orders",
        group: "channel",
        xLabel: "Ad spend",
        yLabel: "Revenue",
        sizeLabel: "Orders",
        groupLabel: "Channel",
      },
      [],
    ).table;
    expect(table.indexLabel).toBe("Campaign");
    expect(table.columns.map((c) => c.label)).toEqual(["Ad spend", "Revenue", "Orders", "Channel"]);
    expect(table.rows[0]).toMatchObject({
      header: "Spring sale",
      cells: ["1,200", "4,800", "160", "Search"],
    });
  });

  it("gives a field the plot draws by twice one column", () => {
    const table = scatterChartModel(
      { ...SCATTER, index: "name", size: "revenue", yLabel: "Revenue", sizeLabel: "Revenue" },
      [],
    ).table;
    expect(table.columns.map((c) => c.key)).toEqual(["spend", "revenue"]);
    expect(table.rows[0]).toMatchObject({ header: "Spring sale", cells: ["1,200", "4,800"] });
  });

  it("keys a legend entry per group with a dot, and leaves a hidden group out of the table", () => {
    const shown = scatterChartModel({ ...SCATTER, group: "channel" }, []);
    expect(shown.legendItems?.map((i) => [i.key, i.shape, i.colorVar])).toEqual([
      ["Search", "point", "var(--color-chart-1)"],
      ["Social", "point", "var(--color-chart-2)"],
    ]);
    const hidden = scatterChartModel({ ...SCATTER, group: "channel" }, ["Social"]);
    expect(hidden.table.rows).toHaveLength(1);
    expect(hidden.legendItems?.find((i) => i.key === "Social")?.hidden).toBe(true);
    expect(hidden.nextHidden("Search")).toBeNull();
    expect(hidden.nextHidden("Social")).toEqual([]);
  });

  it("shows no legend for ungrouped points unless asked, and then names them for y", () => {
    expect(scatterChartModel(SCATTER, []).legendItems).toBeNull();
    const asked = scatterChartModel({ ...SCATTER, yLabel: "Revenue", legend: true }, []);
    expect(asked.legendItems?.map((i) => i.label)).toEqual(["Revenue"]);
    expect(asked.spec).toMatchObject({ kind: "scatter", x: "spend", y: "revenue" });
  });
});

describe("dotChartModel", () => {
  const DOT: DotChartInput = {
    data: [
      { store: "Leeds", last: 42, now: 58 },
      { store: "Bristol", last: 35, now: 31 },
    ],
    index: "store",
    series: [
      { key: "last", label: "Last year" },
      { key: "now", label: "This year" },
    ],
    height: 240,
    locale: "en-US",
  };

  it("passes the variant and orientation through, and tables a column per series", () => {
    const model = dotChartModel(
      { ...DOT, variant: "dumbbell", orientation: "vertical", indexLabel: "Store" },
      [],
    );
    expect(model.spec).toMatchObject({ kind: "dot", variant: "dumbbell", orientation: "vertical" });
    expect(model.table.indexLabel).toBe("Store");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Last year", "This year"]);
    expect(model.table.rows[1]).toMatchObject({ header: "Bristol", cells: ["35", "31"] });
  });

  it("keys each series in the legend with a dot, and never hides the last one shown", () => {
    const model = dotChartModel(DOT, ["now"]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.hidden])).toEqual([
      ["last", "point", false],
      ["now", "point", true],
    ]);
    expect(model.nextHidden("last")).toBeNull();
    expect(model.nextHidden("now")).toEqual([]);
  });
});

describe("composedChartModel", () => {
  const COMPOSED: ComposedChartInput = {
    data: [
      { month: "Jan", sessions: 1200, rate: 0.031 },
      { month: "Feb", sessions: 1500, rate: 0.027 },
    ],
    index: "month",
    series: [
      { key: "sessions", label: "Sessions", type: "bar" },
      { key: "rate", label: "Conversion", type: "line", axis: "secondary" },
    ],
    secondaryValueFormat: { style: "percent", maximumFractionDigits: 1 },
    height: 240,
    locale: "en-US",
  };

  it("keys each series as it is drawn, and marks the one on the right axis", () => {
    const model = composedChartModel(COMPOSED, []);
    expect(model.legendItems?.map((i) => [i.key, i.label, i.shape])).toEqual([
      ["sessions", "Sessions", "rect"],
      ["rate", "Conversion (right axis)", "line"],
    ]);
    const named = composedChartModel({ ...COMPOSED, secondaryAxisLabel: "axe de droite" }, []);
    expect(named.legendItems?.[1]?.label).toBe("Conversion (axe de droite)");
  });

  it("writes a right-axis series in its own units in the table, and names no axis there", () => {
    const model = composedChartModel(COMPOSED, []);
    expect(model.table.columns.map((c) => c.label)).toEqual(["Sessions", "Conversion"]);
    expect(model.table.rows[0]).toMatchObject({ header: "Jan", cells: ["1,200", "3.1%"] });
  });

  it("marks no axis when every series is on one", () => {
    const one = COMPOSED.series.map((s) => ({ ...s, axis: undefined }));
    const model = composedChartModel({ ...COMPOSED, series: one }, []);
    expect(model.legendItems?.map((i) => i.label)).toEqual(["Sessions", "Conversion"]);
    expect(model.spec).toMatchObject({
      kind: "composed",
      secondaryValueFormat: COMPOSED.secondaryValueFormat,
    });
  });
});

describe("waterfallChartModel", () => {
  const WATERFALL: WaterfallChartInput = {
    data: [
      { month: "Opening", cash: 1200, balance: true },
      { month: "Sales", cash: 800 },
      { month: "Payroll", cash: -950 },
      { month: "Closing", balance: true },
    ],
    index: "month",
    value: "cash",
    total: "balance",
    valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
    height: 240,
    locale: "en-US",
  };

  it("tables each step's change and the running total after it, as a ledger", () => {
    const model = waterfallChartModel({ ...WATERFALL, indexLabel: "Month" }, []);
    expect(model.table.indexLabel).toBe("Month");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Change", "Total"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Opening", "–", "$1,200"],
      ["Sales", "+$800", "$2,000"],
      ["Payroll", "-$950", "$1,050"],
      ["Closing", "–", "$1,050"],
    ]);
  });

  it("keys the kinds of step the data has, in the words given", () => {
    const model = waterfallChartModel(WATERFALL, []);
    expect(model.legendItems?.map((i) => [i.key, i.label, i.shape, i.colorVar])).toEqual([
      ["increase", "Increase", "rect", "var(--color-chart-1)"],
      ["decrease", "Decrease", "rect", "var(--color-chart-2)"],
      ["total", "Total", "rect", "var(--color-chart-other)"],
    ]);
    const named = waterfallChartModel(
      { ...WATERFALL, increaseLabel: "In", decreaseLabel: "Out", totalLabel: "Balance", valueLabel: "Flow" },
      [],
    );
    expect(named.legendItems?.map((i) => i.label)).toEqual(["In", "Out", "Balance"]);
    expect(named.table.columns.map((c) => c.label)).toEqual(["Flow", "Balance"]);
    expect(named.spec.labels).toEqual({ increase: "In", decrease: "Out", total: "Balance" });
    // No totals, no total in the legend.
    const changes = waterfallChartModel({ ...WATERFALL, total: undefined }, []);
    expect(changes.legendItems?.map((i) => i.key)).toEqual(["increase", "decrease"]);
  });

  it("hides a kind from the plot, never the last one shown, and keeps the table whole", () => {
    const model = waterfallChartModel(WATERFALL, []);
    expect(model.nextHidden("total")).toEqual(["total"]);
    const two = waterfallChartModel(WATERFALL, ["total", "decrease"]);
    expect(two.nextHidden("increase")).toBeNull();
    expect(two.legendItems?.find((i) => i.key === "increase")?.locked).toBe(true);
    expect(two.table.rows).toHaveLength(4);
    expect(two.spec.hidden).toEqual(["total", "decrease"]);
  });
});

describe("funnelChartModel", () => {
  const FUNNEL: FunnelChartInput = {
    data: [
      { stage: "Visited", people: 2_000 },
      { stage: "Signed up", people: 500 },
      { stage: "Paid", people: null },
    ],
    index: "stage",
    value: "people",
    height: 240,
    locale: "en-US",
  };

  it("tables each stage's value with the share of the stage before and of the first", () => {
    const model = funnelChartModel({ ...FUNNEL, indexLabel: "Stage", valueLabel: "People" }, []);
    expect(model.table.indexLabel).toBe("Stage");
    expect(model.table.columns.map((c) => c.label)).toEqual(["People", "Conversion", "Overall"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Visited", "2,000", "–", "100%"],
      ["Signed up", "500", "25%", "25%"],
      ["Paid", "–", "0%", "0%"],
    ]);
    expect(model.spec.valueLabel).toBe("People");
  });

  it("names the value by its field and the shares as asked", () => {
    const model = funnelChartModel(
      { ...FUNNEL, conversionLabel: "From before", overallLabel: "From visits" },
      [],
    );
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "people",
      "From before",
      "From visits",
    ]);
    expect(model.spec.labels).toEqual({ conversion: "From before", overall: "From visits" });
  });

  it("shows a legend only when asked, and never hides its one measure", () => {
    expect(funnelChartModel(FUNNEL, []).legendItems).toBeNull();
    const keyed = funnelChartModel({ ...FUNNEL, legend: true, valueLabel: "People" }, []);
    expect(keyed.legendItems?.map((i) => [i.key, i.label, i.shape, i.colorVar])).toEqual([
      ["people", "People", "rect", "var(--color-chart-1)"],
    ]);
    expect(keyed.nextHidden("people")).toBeNull();
    expect(funnelChartModel({ ...FUNNEL, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("candlestickChartModel", () => {
  const CANDLESTICK: CandlestickChartInput = {
    data: [
      { day: "Mar 2", o: 100, h: 104, l: 99, c: 103 },
      { day: "Mar 3", o: 103, h: 105, l: 97, c: 98 },
      { day: "Mar 4", o: 98, h: null, l: 96, c: 99 },
    ],
    index: "day",
    open: "o",
    high: "h",
    low: "l",
    close: "c",
    valueFormat: { style: "currency", currency: "USD", maximumFractionDigits: 0 },
    height: 240,
    locale: "en-US",
  };

  it("tables each period's four values, and a dash for a period missing any", () => {
    const model = candlestickChartModel({ ...CANDLESTICK, indexLabel: "Day" }, []);
    expect(model.table.indexLabel).toBe("Day");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Open", "High", "Low", "Close"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Mar 2", "$100", "$104", "$99", "$103"],
      ["Mar 3", "$103", "$105", "$97", "$98"],
      ["Mar 4", "–", "–", "–", "–"],
    ]);
    expect(model.spec).toMatchObject({ open: "o", high: "h", low: "l", close: "c" });
  });

  it("keys up candles hollow and down ones filled, in the words given", () => {
    const model = candlestickChartModel(CANDLESTICK, []);
    expect(model.legendItems?.map((i) => [i.key, i.label, i.shape, i.colorVar])).toEqual([
      ["up", "Up", "hollow", "var(--color-chart-1)"],
      ["down", "Down", "rect", "var(--color-chart-2)"],
    ]);
    const named = candlestickChartModel(
      { ...CANDLESTICK, upLabel: "Gain", downLabel: "Loss", openLabel: "First", closeLabel: "Last" },
      [],
    );
    expect(named.legendItems?.map((i) => i.label)).toEqual(["Gain", "Loss"]);
    expect(named.table.columns.map((c) => c.label)).toEqual(["First", "High", "Low", "Last"]);
    expect(named.spec.labels).toEqual({
      up: "Gain",
      down: "Loss",
      open: "First",
      high: "High",
      low: "Low",
      close: "Last",
    });
    // Only rises: one kind, and no legend for it.
    const rising = candlestickChartModel({ ...CANDLESTICK, data: CANDLESTICK.data.slice(0, 1) }, []);
    expect(rising.legendItems).toBeNull();
  });

  it("hides a kind from the plot, never the last one shown, and keeps the table whole", () => {
    const model = candlestickChartModel(CANDLESTICK, []);
    expect(model.nextHidden("down")).toEqual(["down"]);
    const one = candlestickChartModel(CANDLESTICK, ["down"]);
    expect(one.nextHidden("up")).toBeNull();
    expect(one.legendItems?.find((i) => i.key === "up")?.locked).toBe(true);
    expect(one.table.rows).toHaveLength(3);
    expect(candlestickChartModel({ ...CANDLESTICK, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("distributionChartModel", () => {
  const WAITS: DistributionChartInput = {
    data: [
      ...[12, 14, 15, 15, 16, 18, 19, 21, 22, 48].map((minutes) => ({ day: "Mon", minutes })),
      ...[8, 9, 11, 12, 12, 13, 15, 16].map((minutes) => ({ day: "Tue", minutes })),
      { day: "Wed", minutes: null },
    ],
    index: "day",
    value: "minutes",
    height: 240,
    locale: "en-US",
  };

  it("tables each group's count, five numbers and outliers, in the order groups appear", () => {
    const model = distributionChartModel({ ...WAITS, indexLabel: "Day" }, []);
    expect(model.table.indexLabel).toBe("Day");
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Count",
      "Min",
      "Q1",
      "Median",
      "Q3",
      "Max",
      "Outliers",
    ]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Mon", "10", "12", "15", "17", "20.5", "48", "1"],
      ["Tue", "8", "8", "10.5", "12", "13.5", "16", "0"],
      ["Wed", "0", "–", "–", "–", "–", "–", "0"],
    ]);
    expect(model.spec.variant).toBe("box");
    expect(model.spec.valueLabel).toBe("minutes");
  });

  it("names the summary's columns as asked, and writes values in the chart's format", () => {
    const model = distributionChartModel(
      {
        ...WAITS,
        summaryLabels: { count: "n", median: "Middle" },
        valueFormat: { style: "unit", unit: "minute", unitDisplay: "narrow" },
      },
      [],
    );
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "n",
      "Min",
      "Q1",
      "Middle",
      "Q3",
      "Max",
      "Outliers",
    ]);
    expect(model.table.rows[0]!.cells).toEqual(["10", "12m", "15m", "17m", "20.5m", "48m", "1"]);
    expect(model.spec.labels).toEqual({ count: "n", median: "Middle" });
  });

  it("grows a ridgeline with its groups, never below the height asked for", () => {
    expect(distributionChartModel({ ...WAITS, variant: "ridgeline" }, []).height).toBe(240);
    const many: DistributionChartInput = {
      ...WAITS,
      variant: "ridgeline",
      data: "ABCDEFGHIJ".split("").flatMap((day) => [1, 2, 3].map((minutes) => ({ day, minutes }))),
    };
    const model = distributionChartModel(many, []);
    expect(model.height).toBe(368);
    expect(model.spec.height).toBe(368);
    // Other variants keep the height they are given.
    expect(distributionChartModel({ ...many, variant: "violin" }, []).height).toBe(240);
  });

  it("shows a legend only when asked, keyed as the variant draws, and never hides its measure", () => {
    expect(distributionChartModel(WAITS, []).legendItems).toBeNull();
    const keyed = distributionChartModel({ ...WAITS, legend: true, valueLabel: "Minutes" }, []);
    expect(keyed.legendItems?.map((i) => [i.key, i.label, i.shape, i.colorVar])).toEqual([
      ["minutes", "Minutes", "rect", "var(--color-chart-1)"],
    ]);
    expect(
      distributionChartModel({ ...WAITS, legend: true, variant: "beeswarm" }, []).legendItems?.[0]
        ?.shape,
    ).toBe("point");
    expect(keyed.nextHidden("minutes")).toBeNull();
  });

  it("is empty with no values to draw, and has readouts otherwise", () => {
    expect(distributionChartModel({ ...WAITS, data: [] }, []).isEmpty).toBe(true);
    expect(
      distributionChartModel({ ...WAITS, data: [{ day: "Mon", minutes: null }] }, []).isEmpty,
    ).toBe(true);
    expect(distributionChartModel(WAITS, []).readouts).toBe(true);
    expect(distributionChartModel({ ...WAITS, tooltip: false }, []).readouts).toBe(false);
  });
});

describe("mapChartModel", () => {
  // Two squares, by id and name.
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
  };
  const MAP: MapChartInput = {
    topology: TOPOLOGY,
    data: [
      { region: "A", visits: 1_200 },
      { region: "Z", visits: 5 },
      { region: "B", visits: null },
    ],
    index: "region",
    value: "visits",
    height: 240,
    locale: "en-US",
  };

  it("tables a choropleth's areas by their shapes' names, and keeps rows naming no shape", () => {
    const model = mapChartModel({ ...MAP, indexLabel: "Region", valueLabel: "Visits" }, []);
    expect(model.table.indexLabel).toBe("Region");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Visits"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Alpha", "1,200"],
      ["Z", "5"],
      ["Beta", "–"],
    ]);
    expect(model.readouts).toBe(true);
  });

  it("tables places with their longitude and latitude, and arrows with their direction", () => {
    const places = [
      { city: "Lagos", lon: 3.39, lat: 6.524, wind: 4, from: 225 },
      { city: "Cairo", lon: 31.2357, lat: 30.0444, wind: 2, from: 10 },
    ];
    const bubble = mapChartModel(
      { ...MAP, variant: "bubble", data: places, index: "city", value: "wind", indexLabel: "City" },
      [],
    );
    expect(bubble.table.columns.map((c) => c.label)).toEqual(["Longitude", "Latitude", "wind"]);
    expect(bubble.table.rows[1]!.header).toBe("Cairo");
    expect(bubble.table.rows[1]!.cells).toEqual(["31.24", "30.04", "2"]);
    const vectors = mapChartModel(
      {
        ...MAP,
        variant: "vectors",
        data: places,
        value: "wind",
        direction: "from",
        lonLabel: "Lon",
        latLabel: "Lat",
        directionLabel: "Heading",
      },
      [],
    );
    expect(vectors.table.columns.map((c) => c.label)).toEqual(["Lon", "Lat", "Heading", "wind"]);
    // With no index, a place is named by where it is.
    expect(vectors.table.rows[0]!.header).toBe("6.52, 3.39");
    expect(vectors.table.rows[0]!.cells).toEqual(["3.39", "6.52", "225°", "4"]);
  });

  it("tables routes from one place to another", () => {
    const model = mapChartModel(
      {
        ...MAP,
        variant: "routes",
        data: [{ origin: "London", dest: "Lima", flights: 3 }],
        from: "origin",
        to: "dest",
        fromLabel: "From",
        toLabel: "To",
        value: "flights",
        places: { London: [0, 51], Lima: [-77, -12] },
      },
      [],
    );
    expect(model.table.indexLabel).toBe("From");
    expect(model.table.columns.map((c) => c.label)).toEqual(["To", "flights"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([["London", "Lima", "3"]]);
  });

  it("keys a choropleth with its graded scale, between the least and most values drawn", () => {
    const data = [
      { region: "A", visits: 1_200 },
      { region: "B", visits: 300 },
      // Names no shape, so it is not drawn and not on the scale.
      { region: "Z", visits: 5 },
    ];
    const model = mapChartModel({ ...MAP, data, valueLabel: "Visits" }, []);
    expect(model.legendItems).toBeNull();
    expect(model.scale).toEqual(
      scaleLegend("sequential", "Visits", [300, 1_200], (v) => v.toLocaleString("en-US")),
    );
    // Values both sides of 0 run on the diverging scale, about 0.
    const signed = mapChartModel(
      { ...MAP, data: [{ region: "A", visits: -20 }, { region: "B", visits: 10 }] },
      [],
    ).scale;
    expect([signed?.kind, signed?.low, signed?.middle, signed?.high]).toEqual([
      "diverging",
      "-20",
      "0",
      "20",
    ]);
    expect(mapChartModel({ ...MAP, data, legend: false }, []).scale).toBeNull();
    // Nothing drawn, nothing to grade.
    expect(mapChartModel({ ...MAP, data: [{ region: "Z", visits: 1 }] }, []).scale).toBeNull();
  });

  it("has no readouts when nothing is drawn, and a key for the other variants only when asked", () => {
    expect(mapChartModel({ ...MAP, data: [{ region: "Z", visits: 1 }] }, []).readouts).toBe(false);
    expect(mapChartModel({ ...MAP, variant: "bubble" }, []).legendItems).toBeNull();
    expect(mapChartModel({ ...MAP, variant: "bubble" }, []).scale).toBeNull();
    const keyed = mapChartModel({ ...MAP, variant: "bubble", legend: true }, []);
    expect(keyed.legendItems?.map((i) => [i.key, i.shape])).toEqual([["visits", "point"]]);
    expect(keyed.nextHidden("visits")).toBeNull();
    expect(mapChartModel({ ...MAP, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("radarChartModel", () => {
  const RADAR: RadarChartInput = {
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
    height: 240,
    locale: "en-US",
  };

  it("tables a row per spoke and a column per series shown", () => {
    const model = radarChartModel({ ...RADAR, indexLabel: "Skill" }, ["b"]);
    expect(model.table.indexLabel).toBe("Skill");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Alpha"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Speed", "3"],
      ["Reach", "4"],
      ["Power", "5"],
    ]);
    expect(model.spec).toMatchObject({ kind: "radar", hidden: ["b"], index: "skill" });
  });

  it("keys each series with a line, hides all but the last, and hands `max` to the plot", () => {
    const model = radarChartModel({ ...RADAR, max: 10 }, ["b"]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.hidden, i.locked])).toEqual([
      ["a", "line", false, true],
      ["b", "line", true, false],
    ]);
    expect(model.nextHidden("a")).toBeNull();
    expect(model.nextHidden("b")).toEqual([]);
    expect(model.spec.max).toBe(10);
    // One series needs no legend.
    expect(radarChartModel({ ...RADAR, series: [RADAR.series[0]!] }, []).legendItems).toBeNull();
    expect(radarChartModel({ ...RADAR, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("radialChartModel", () => {
  const RADIAL: RadialChartInput = {
    data: [
      { hour: "00", a: 2, b: 1 },
      { hour: "06", a: 8, b: 5 },
      { hour: "12", a: 6, b: 9 },
      { hour: "18", a: 5, b: 4 },
    ],
    index: "hour",
    series: [
      { key: "a", label: "Alpha" },
      { key: "b", label: "Beta" },
    ],
    height: 240,
    locale: "en-US",
  };

  it("tables a row per spoke and a column per series shown", () => {
    const model = radialChartModel({ ...RADIAL, indexLabel: "Hour" }, ["a"]);
    expect(model.table.indexLabel).toBe("Hour");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Beta"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["00", "1"],
      ["06", "5"],
      ["12", "9"],
      ["18", "4"],
    ]);
    expect(model.spec).toMatchObject({ kind: "radial", hidden: ["a"], index: "hour" });
  });

  it("keys bars with a square and lines with a line, and hands `variant` and `max` to the plot", () => {
    const bars = radialChartModel(RADIAL, []);
    expect(bars.legendItems?.map((i) => i.shape)).toEqual(["rect", "rect"]);
    const lines = radialChartModel({ ...RADIAL, variant: "area", max: 20 }, ["b"]);
    expect(lines.legendItems?.map((i) => [i.key, i.shape, i.hidden, i.locked])).toEqual([
      ["a", "line", false, true],
      ["b", "line", true, false],
    ]);
    expect(lines.nextHidden("a")).toBeNull();
    expect(lines.nextHidden("b")).toEqual([]);
    expect(lines.spec).toMatchObject({ variant: "area", max: 20 });
    // One series needs no legend.
    expect(radialChartModel({ ...RADIAL, series: [RADIAL.series[0]!] }, []).legendItems).toBeNull();
    expect(radialChartModel({ ...RADIAL, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("gaugeChartModel", () => {
  const RINGS: GaugeChartInput = {
    data: [
      { goal: "Orders", done: 412, target: 500 },
      { goal: "Tickets", done: 38, target: 45 },
      { goal: "Reviews", done: 12, target: 12 },
    ],
    index: "goal",
    value: "done",
    max: "target",
    shape: "ring",
    height: 240,
    locale: "en-US",
  };

  it("tables a row per ring shown, with its value, maximum and share", () => {
    const model = gaugeChartModel({ ...RINGS, indexLabel: "Goal", valueLabel: "Done" }, [
      "Tickets",
    ]);
    expect(model.table.indexLabel).toBe("Goal");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Done", "Max", "Share"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Orders", "412", "500", "82.4%"],
      ["Reviews", "12", "12", "100%"],
    ]);
    expect(model.spec).toMatchObject({ kind: "gauge", hidden: ["Tickets"], shape: "ring" });
  });

  it("keys each ring with a square, keeps the last one shown, and needs no legend for one", () => {
    const model = gaugeChartModel(RINGS, ["Orders", "Tickets"]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.hidden, i.locked])).toEqual([
      ["Orders", "rect", true, false],
      ["Tickets", "rect", true, false],
      ["Reviews", "rect", false, true],
    ]);
    expect(model.nextHidden("Reviews")).toBeNull();
    expect(model.nextHidden("Orders")).toEqual(["Tickets"]);
    const one = gaugeChartModel({ ...RINGS, data: [RINGS.data[0]!], max: 600 }, []);
    expect(one.legendItems).toBeNull();
    expect(one.table.rows[0]!.cells).toEqual(["412", "600", "68.7%"]);
    expect(gaugeChartModel({ ...RINGS, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("histogramChartModel", () => {
  // Two groups over bins 10 wide: 0–10, 10–20, 20–30, 30–40.
  const ORDERS = [
    { value: 4, channel: "Web" },
    { value: 12, channel: "Web" },
    { value: 15, channel: "Store" },
    { value: 18, channel: "Web" },
    { value: 22, channel: "Store" },
    { value: 27, channel: "Store" },
    { value: 31, channel: "Web" },
    { value: null, channel: "Web" },
  ];
  const HISTOGRAM: HistogramChartInput = {
    data: ORDERS,
    value: "value",
    bins: { width: 10 },
    height: 240,
    locale: "en-US",
  };

  it("tables each bin's span and count, named for what is counted", () => {
    const model = histogramChartModel({ ...HISTOGRAM, valueLabel: "Order value" }, []);
    expect(model.table.indexLabel).toBe("Order value");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Count"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["0–10", "1"],
      ["10–20", "3"],
      ["20–30", "2"],
      ["30–40", "1"],
    ]);
    expect(model.legendItems).toBeNull();
    expect(model.spec.measureLabel).toBe("Count");
  });

  it("gives each group a column, a colour by first appearance and a legend entry", () => {
    const model = histogramChartModel({ ...HISTOGRAM, group: "channel" }, []);
    expect(model.table.columns.map((c) => c.label)).toEqual(["Web", "Store"]);
    expect(model.table.rows.map((r) => r.cells)).toEqual([
      ["1", "0"],
      ["2", "1"],
      ["0", "2"],
      ["1", "0"],
    ]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.colorVar])).toEqual([
      ["Web", "rect", "var(--color-chart-1)"],
      ["Store", "rect", "var(--color-chart-2)"],
    ]);
    // Hiding one takes its column, and keeps the bins.
    const hidden = histogramChartModel({ ...HISTOGRAM, group: "channel" }, ["Web"]);
    expect(hidden.table.columns.map((c) => c.label)).toEqual(["Store"]);
    expect(hidden.table.rows).toHaveLength(4);
    expect(hidden.nextHidden("Store")).toBeNull();
    expect(hidden.nextHidden("Web")).toEqual([]);
  });

  it("tables a density at each bin's middle", () => {
    const model = histogramChartModel({ ...HISTOGRAM, variant: "density" }, []);
    expect(model.table.columns.map((c) => c.label)).toEqual(["Density"]);
    expect(model.table.rows.map((r) => r.header)).toEqual(["5", "15", "25", "35"]);
    const densities = model.table.rows.map((r) => Number(r.cells[0]));
    expect(densities.every((d) => d > 0 && d < 1)).toBe(true);
    // Most of the values sit in the middle two bins.
    expect(densities[1]!).toBeGreaterThan(densities[0]!);
    expect(densities[2]!).toBeGreaterThan(densities[3]!);
    expect(model.legendItems).toBeNull();
    const keyed = histogramChartModel({ ...HISTOGRAM, variant: "density", group: "channel" }, []);
    expect(keyed.legendItems?.map((i) => i.shape)).toEqual(["line", "line"]);
  });

  it("tables an ECDF's share at or below each bin's upper edge, rising to 100%", () => {
    const model = histogramChartModel(
      { ...HISTOGRAM, variant: "ecdf", group: "channel", measureLabel: "At or below" },
      [],
    );
    expect(model.spec.measureLabel).toBe("At or below");
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["10", "25%", "0%"],
      ["20", "75%", "33.3%"],
      ["30", "75%", "100%"],
      ["40", "100%", "100%"],
    ]);
  });

  it("is empty with no values to bin", () => {
    expect(histogramChartModel({ ...HISTOGRAM, data: [] }, []).isEmpty).toBe(true);
    const blank = histogramChartModel({ ...HISTOGRAM, data: [{ value: null }] }, []);
    expect(blank.isEmpty).toBe(true);
    expect(blank.readouts).toBe(false);
    expect(blank.table.rows).toHaveLength(0);
  });
});

describe("sankeyChartModel", () => {
  const SANKEY: SankeyChartInput = {
    data: [
      { from: "Search", to: "Product page", visits: 1_200 },
      { from: "Social", to: "Product page", visits: 300 },
      { from: "Product page", to: "Checkout", visits: 450 },
      // Nothing flows: not drawn, so not in the table.
      { from: "Social", to: "Checkout", visits: 0 },
    ],
    source: "from",
    target: "to",
    value: "visits",
    height: 240,
    locale: "en-US",
  };

  it("tables each flow it draws, from, to and how much, in the data's order", () => {
    const model = sankeyChartModel(
      { ...SANKEY, sourceLabel: "From", targetLabel: "To", valueLabel: "Visits" },
      [],
    );
    expect(model.table.indexLabel).toBe("From");
    expect(model.table.columns.map((c) => c.label)).toEqual(["To", "Visits"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Search", "Product page", "1,200"],
      ["Social", "Product page", "300"],
      ["Product page", "Checkout", "450"],
    ]);
    expect(model.spec.valueLabel).toBe("Visits");
    expect(model.readouts).toBe(true);
  });

  it("names the columns by their fields, and a node's totals as asked", () => {
    const model = sankeyChartModel({ ...SANKEY, inLabel: "Arrived", outLabel: "Left" }, []);
    expect(model.table.indexLabel).toBe("from");
    expect(model.table.columns.map((c) => c.label)).toEqual(["to", "visits"]);
    expect(model.spec.labels).toEqual({ in: "Arrived", out: "Left" });
  });

  it("shows a legend of its nodes only when asked, none of them hideable", () => {
    expect(sankeyChartModel(SANKEY, []).legendItems).toBeNull();
    const keyed = sankeyChartModel({ ...SANKEY, legend: true }, []);
    expect(keyed.legendItems?.map((i) => [i.label, i.shape, i.colorVar, i.locked])).toEqual([
      ["Search", "rect", "var(--color-chart-1)", true],
      ["Product page", "rect", "var(--color-chart-2)", true],
      ["Social", "rect", "var(--color-chart-3)", true],
      ["Checkout", "rect", "var(--color-chart-4)", true],
    ]);
    expect(keyed.nextHidden("Search")).toBeNull();
    expect(sankeyChartModel({ ...SANKEY, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("treeChartModel", () => {
  const TREE: TreeChartInput = {
    data: [
      { team: "Design systems" },
      { team: "Platform", lead: "Design systems", people: 5 },
      { team: "Docs", lead: "Design systems", people: 2 },
      { team: "Tokens", lead: "Platform", people: 3 },
      // Its lead names no team: left out, so not in the table.
      { team: "Research", lead: "Studio", people: 4 },
    ],
    index: "team",
    parent: "lead",
    value: "people",
    height: 240,
    locale: "en-US",
  };

  it("tables the nodes depth first, each with its parent, level and value", () => {
    const model = treeChartModel(
      { ...TREE, indexLabel: "Team", parentLabel: "Reports to", valueLabel: "People" },
      [],
    );
    expect(model.table.indexLabel).toBe("Team");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Reports to", "Level", "People"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Design systems", "–", "1", "7"],
      ["Platform", "Design systems", "2", "5"],
      ["Tokens", "Platform", "3", "3"],
      ["Docs", "Design systems", "2", "2"],
    ]);
    expect(model.spec.labels).toEqual({ parent: "Reports to", level: "Level" });
    expect(model.readouts).toBe(true);
  });

  it("leaves the value column out without a value field", () => {
    const model = treeChartModel({ ...TREE, value: undefined }, []);
    expect(model.table.indexLabel).toBe("team");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Parent", "Level"]);
  });

  it("shows a legend of its one series only when asked, keyed as its nodes are drawn", () => {
    expect(treeChartModel(TREE, []).legendItems).toBeNull();
    const dots = treeChartModel({ ...TREE, legend: true }, []).legendItems;
    expect(dots?.map((i) => [i.shape, i.colorVar])).toEqual([["point", "var(--color-chart-1)"]]);
    const boxes = treeChartModel({ ...TREE, legend: true, orientation: "vertical" }, []);
    expect(boxes.legendItems?.[0]?.shape).toBe("rect");
    expect(boxes.nextHidden("team")).toBeNull();
    expect(treeChartModel({ ...TREE, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("networkChartModel", () => {
  const NETWORK: NetworkChartInput = {
    data: [
      { name: "Vinny", team: "Design" },
      { name: "Tony", team: "Engineering" },
      { name: "Carmela", team: "Engineering" },
      { name: "Paulie", team: "Docs" },
    ],
    links: [
      { from: "Vinny", to: "Tony", reviews: 1_200 },
      { from: "Tony", to: "Carmela", reviews: 4 },
      // Joins a node no row has: left out, so not in the table.
      { from: "Carmela", to: "Zed", reviews: 9 },
    ],
    index: "name",
    group: "team",
    source: "from",
    target: "to",
    value: "reviews",
    height: 240,
    locale: "en-US",
  };

  it("tables each node with its group, its link count and what it links to", () => {
    const model = networkChartModel(
      { ...NETWORK, indexLabel: "Person", groupLabel: "Team", valueLabel: "Reviews" },
      [],
    );
    expect(model.table.indexLabel).toBe("Person");
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Team",
      "Links",
      "Linked to (Reviews)",
    ]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Vinny", "Design", "1", "Tony (1,200)"],
      ["Tony", "Engineering", "2", "Vinny (1,200), Carmela (4)"],
      ["Carmela", "Engineering", "1", "Tony (4)"],
      ["Paulie", "Docs", "0", "–"],
    ]);
    expect(model.readouts).toBe(true);
  });

  it("names the columns by their fields, and leaves out the group and the value when not given", () => {
    const model = networkChartModel(
      { ...NETWORK, group: undefined, value: undefined, linksLabel: "Reviewers" },
      [],
    );
    expect(model.table.indexLabel).toBe("name");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Reviewers", "Linked to"]);
    expect(model.table.rows[1]!.cells).toEqual(["2", "Vinny, Carmela"]);
    expect(model.legendItems).toBeNull();
  });

  it("keys its groups as points, in the order they first appear, and hides them", () => {
    const model = networkChartModel(NETWORK, ["Docs"]);
    expect(model.legendItems?.map((i) => [i.label, i.shape, i.colorVar, i.hidden])).toEqual([
      ["Design", "point", "var(--color-chart-1)", false],
      ["Engineering", "point", "var(--color-chart-2)", false],
      ["Docs", "point", "var(--color-chart-3)", true],
    ]);
    // A hidden group's nodes leave the table.
    expect(model.table.rows.map((r) => r.header)).toEqual(["Vinny", "Tony", "Carmela"]);
    expect(model.nextHidden("Design")).toEqual(["Docs", "Design"]);
    expect(model.nextHidden("Docs")).toEqual([]);
    expect(networkChartModel({ ...NETWORK, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("heatmapChartModel", () => {
  const HEATMAP: HeatmapChartInput = {
    data: [
      { day: "Mon", slot: "Morning", visits: 120 },
      { day: "Mon", slot: "Evening", visits: 40 },
      { day: "Tue", slot: "Morning", visits: 80 },
      // Tuesday evening has no row, and Wednesday morning no number.
      { day: "Wed", slot: "Morning", visits: null },
      { day: "Wed", slot: "Evening", visits: 0 },
    ],
    x: "slot",
    y: "day",
    value: "visits",
    height: 240,
    locale: "en-US",
  };

  it("tables the grid as a matrix, rows by columns, with a dash for each missing cell", () => {
    const model = heatmapChartModel({ ...HEATMAP, yLabel: "Day" }, []);
    expect(model.table.indexLabel).toBe("Day");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Morning", "Evening"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Mon", "120", "40"],
      ["Tue", "80", "–"],
      ["Wed", "–", "0"],
    ]);
    expect(model.legendItems).toBeNull();
    expect(model.nextHidden("visits")).toBeNull();
    expect(model.readouts).toBe(true);
  });

  it("keys its colour with a sequential scale legend over the values", () => {
    const model = heatmapChartModel({ ...HEATMAP, valueLabel: "Visits" }, []);
    expect(model.scale).toEqual({
      kind: "sequential",
      label: "Visits",
      colors: [1, 2, 3, 4, 5, 6, 7].map(seqColorVar),
      low: "0",
      high: "120",
    });
    expect(heatmapChartModel({ ...HEATMAP, legend: false }, []).scale).toBeNull();
  });

  it("runs a diverging scale either side of 0, as far as the furthest value", () => {
    const data = [
      { region: "North", month: "Jan", change: -0.1 },
      { region: "North", month: "Feb", change: 0.4 },
    ];
    const model = heatmapChartModel(
      {
        ...HEATMAP,
        data,
        x: "month",
        y: "region",
        value: "change",
        colorScale: "diverging",
        valueFormat: { style: "percent" },
      },
      [],
    );
    expect(model.scale?.colors).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(divColorVar));
    expect([model.scale?.low, model.scale?.middle, model.scale?.high]).toEqual([
      "-40%",
      "0%",
      "40%",
    ]);
    expect(model.spec.colorScale).toBe("diverging");
  });

  it("is empty with no rows, and shows no scale or readouts", () => {
    const model = heatmapChartModel({ ...HEATMAP, data: [] }, []);
    expect(model.isEmpty).toBe(true);
    expect(model.scale).toBeNull();
    expect(model.readouts).toBe(false);
    expect(heatmapChartModel({ ...HEATMAP, tooltip: false }, []).readouts).toBe(false);
  });
});

describe("waffleChartModel", () => {
  const WAFFLE: WaffleChartInput = {
    data: [
      { plan: "Annual", members: 60 },
      { plan: "Monthly", members: 30 },
      { plan: "Trial", members: 10 },
    ],
    index: "plan",
    value: "members",
    height: 240,
    locale: "en-US",
  };

  it("lists each part's value and its share of the whole", () => {
    const model = waffleChartModel(WAFFLE, []);
    expect(model.table.indexLabel).toBe("plan");
    expect(model.table.columns.map((c) => c.label)).toEqual(["members", "Share"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Annual", "60", "60%"],
      ["Monthly", "30", "30%"],
      ["Trial", "10", "10%"],
    ]);
    expect(model.legendItems?.map((i) => [i.label, i.shape])).toEqual([
      ["Annual", "rect"],
      ["Monthly", "rect"],
      ["Trial", "rect"],
    ]);
    expect(model.scale).toBeUndefined();
    expect(model.readouts).toBe(true);
  });

  it("gives shares of a total, and leaves a single part's legend out", () => {
    const model = waffleChartModel(
      { ...WAFFLE, data: [{ plan: "Renewed", members: 73 }], total: 200, shareLabel: "Of all" },
      [],
    );
    expect(model.table.columns.map((c) => c.label)).toEqual(["members", "Of all"]);
    expect(model.table.rows[0]!.cells).toEqual(["73", "36.5%"]);
    expect(model.legendItems).toBeNull();
    expect(model.spec.total).toBe(200);
  });

  it("drops a hidden part from the table, shares among the rest, and keeps one shown", () => {
    const model = waffleChartModel(WAFFLE, ["Annual"]);
    expect(model.table.rows.map((r) => [r.header, r.cells[1]])).toEqual([
      ["Monthly", "75%"],
      ["Trial", "25%"],
    ]);
    expect(model.spec.hidden).toEqual(["Annual"]);
    expect(model.nextHidden("Annual")).toEqual([]);
    expect(waffleChartModel(WAFFLE, ["Annual", "Monthly"]).nextHidden("Trial")).toBeNull();
  });

  it("is empty with no rows, and has no readouts", () => {
    const model = waffleChartModel({ ...WAFFLE, data: [] }, []);
    expect(model.isEmpty).toBe(true);
    expect(model.readouts).toBe(false);
    expect(waffleChartModel({ ...WAFFLE, tooltip: false }, []).readouts).toBe(false);
  });
});

describe("ganttChartModel", () => {
  const day = (d: number) => new Date(2026, 2, d).getTime();
  const GANTT: GanttChartInput = {
    data: [
      { task: "Research", start: day(2), end: day(6), team: "Design" },
      { task: "Build", start: day(9), end: day(23), team: "Engineering" },
      { task: "Launch notes", start: null, end: day(27), team: "Marketing" },
    ],
    index: "task",
    start: "start",
    end: "end",
    height: 240,
    locale: "en-US",
  };

  it("lists each task's start, end and duration, with a dash for what it lacks", () => {
    const model = ganttChartModel(GANTT, []);
    expect(model.table.indexLabel).toBe("task");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Start", "End", "Duration"]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Research", "Mar 2, 2026", "Mar 6, 2026", "4 days"],
      ["Build", "Mar 9, 2026", "Mar 23, 2026", "14 days"],
      ["Launch notes", "–", "Mar 27, 2026", "–"],
    ]);
    expect(model.legendItems).toBeNull();
    expect(model.readouts).toBe(true);
    expect(model.height).toBe(240);
  });

  it("adds the group as a column and a legend, keyed by squares", () => {
    const model = ganttChartModel(
      { ...GANTT, group: "team", groupLabel: "Team", indexLabel: "Task", startLabel: "From" },
      [],
    );
    expect(model.table.indexLabel).toBe("Task");
    expect(model.table.columns.map((c) => c.label)).toEqual(["Team", "From", "End", "Duration"]);
    expect(model.table.rows[0]!.cells[0]).toBe("Design");
    expect(model.legendItems?.map((i) => [i.label, i.shape])).toEqual([
      ["Design", "rect"],
      ["Engineering", "rect"],
      ["Marketing", "rect"],
    ]);
  });

  it("drops a hidden group's tasks from the table, and keeps one group shown", () => {
    const model = ganttChartModel({ ...GANTT, group: "team" }, ["Design"]);
    expect(model.table.rows.map((r) => r.header)).toEqual(["Build", "Launch notes"]);
    expect(model.spec.hidden).toEqual(["Design"]);
    expect(model.nextHidden("Design")).toEqual([]);
    expect(
      ganttChartModel({ ...GANTT, group: "team" }, ["Design", "Engineering"]).nextHidden(
        "Marketing",
      ),
    ).toBeNull();
  });

  it("lists references as footnotes, writing their times as the table does", () => {
    const model = ganttChartModel(
      {
        ...GANTT,
        references: [
          { label: "Today", value: "2026-03-12" },
          { label: "Freeze", from: day(19), to: day(23) },
        ],
      },
      [],
    );
    expect(model.table.footnotes).toEqual([
      { key: "0", header: "Today", text: "Mar 12, 2026" },
      { key: "1", header: "Freeze", text: "Mar 19, 2026–Mar 23, 2026" },
    ]);
  });

  it("grows past its height to give every task a row", () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      task: `T${i}`,
      start: day(1),
      end: day(2),
    }));
    const model = ganttChartModel({ ...GANTT, data: many }, []);
    expect(model.height).toBe(12 * GANTT_ROW_HEIGHT + 32);
    expect(model.spec.height).toBe(model.height);
    expect(ganttChartModel({ ...GANTT, data: many, height: 600 }, []).height).toBe(600);
  });

  it("is empty with no rows, and has no readouts", () => {
    const model = ganttChartModel({ ...GANTT, data: [] }, []);
    expect(model.isEmpty).toBe(true);
    expect(model.readouts).toBe(false);
    expect(ganttChartModel({ ...GANTT, tooltip: false }, []).readouts).toBe(false);
  });
});

describe("treemapChartModel", () => {
  const BUDGET: TreemapChartInput = {
    data: [
      { team: "Company" },
      { team: "Engineering", parent: "Company" },
      { team: "Platform", parent: "Engineering", spend: 40 },
      { team: "Product", parent: "Engineering", spend: 30 },
      { team: "Sales", parent: "Company", spend: 50 },
    ],
    index: "team",
    value: "spend",
    height: 240,
    locale: "en-US",
  };

  it("tables every node, parent first, with its parent, value and both shares", () => {
    const model = treemapChartModel({ ...BUDGET, indexLabel: "Team", valueLabel: "Spend" }, []);
    expect(model.table.indexLabel).toBe("Team");
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Parent",
      "Spend",
      "Share of parent",
      "Share of total",
    ]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Company", "–", "120", "–", "100%"],
      ["Engineering", "Company", "70", "58.3%", "58.3%"],
      ["Platform", "Engineering", "40", "57.1%", "33.3%"],
      ["Product", "Engineering", "30", "42.9%", "25%"],
      ["Sales", "Company", "50", "41.7%", "41.7%"],
    ]);
  });

  it("keys the lone root's children in the legend, and hides them as a donut hides slices", () => {
    const model = treemapChartModel(BUDGET, []);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.colorVar])).toEqual([
      ["Engineering", "rect", "var(--color-chart-1)"],
      ["Sales", "rect", "var(--color-chart-2)"],
    ]);
    expect(model.nextHidden("Sales")).toEqual(["Sales"]);
    // Not a branch: nothing to hide.
    expect(model.nextHidden("Platform")).toBeNull();
    const hidden = treemapChartModel(BUDGET, ["Sales"]);
    expect(hidden.table.rows.map((r) => r.header)).toEqual([
      "Company",
      "Engineering",
      "Platform",
      "Product",
    ]);
    // The whole is what is left.
    expect(hidden.table.rows[0]!.cells).toEqual(["–", "70", "–", "100%"]);
    expect(hidden.legendItems?.map((i) => [i.hidden, i.locked])).toEqual([
      [false, true],
      [true, false],
    ]);
    expect(hidden.nextHidden("Engineering")).toBeNull();
    expect(hidden.nextHidden("Sales")).toEqual([]);
  });

  it("names the shares and the parent column as asked, and passes nested through", () => {
    const model = treemapChartModel(
      {
        ...BUDGET,
        parentLabel: "Department",
        parentShareLabel: "Of department",
        totalShareLabel: "Of budget",
        nested: true,
      },
      [],
    );
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Department",
      "spend",
      "Of department",
      "Of budget",
    ]);
    expect(model.spec).toMatchObject({
      kind: "treemap",
      nested: true,
      parentShareLabel: "Of department",
      totalShareLabel: "Of budget",
    });
    expect(model.readouts).toBe(true);
    expect(treemapChartModel({ ...BUDGET, tooltip: false }, []).readouts).toBe(false);
    expect(treemapChartModel({ ...BUDGET, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("sunburstChartModel", () => {
  const BUDGET: TreemapChartInput = {
    data: [
      { team: "Engineering" },
      { team: "Platform", parent: "Engineering", spend: 40 },
      { team: "Product", parent: "Engineering", spend: 30 },
      { team: "Sales", spend: 50 },
    ],
    index: "team",
    value: "spend",
    height: 240,
    locale: "en-US",
  };

  it("tables every node as the treemap does, and keys every root in the legend", () => {
    const model = sunburstChartModel({ ...BUDGET, valueLabel: "Spend" }, []);
    expect(model.spec.kind).toBe("sunburst");
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Engineering", "–", "70", "–", "58.3%"],
      ["Platform", "Engineering", "40", "57.1%", "33.3%"],
      ["Product", "Engineering", "30", "42.9%", "25%"],
      ["Sales", "–", "50", "–", "41.7%"],
    ]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.colorVar])).toEqual([
      ["Engineering", "rect", "var(--color-chart-1)"],
      ["Sales", "rect", "var(--color-chart-2)"],
    ]);
    expect(model.nextHidden("Engineering")).toEqual(["Engineering"]);
    expect(sunburstChartModel({ ...BUDGET, labels: false }, []).spec.labels).toBe(false);
    expect(sunburstChartModel({ ...BUDGET, data: [] }, []).isEmpty).toBe(true);
  });
});

describe("marimekkoChartModel", () => {
  const CHANNELS: MarimekkoChartInput = {
    data: [
      { channel: "Online", gardens: 60, pods: 40 },
      { channel: "Retail", gardens: 50, pods: 0 },
    ],
    index: "channel",
    series: [
      { key: "gardens", label: "Gardens" },
      { key: "pods", label: "Seed pods" },
    ],
    height: 240,
    locale: "en-US",
  };

  it("tables every cell with its shares, and keys every series in the legend", () => {
    const model = marimekkoChartModel({ ...CHANNELS, indexLabel: "Channel" }, []);
    expect(model.spec.kind).toBe("marimekko");
    expect(model.table.indexLabel).toBe("Channel");
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Series",
      "Value",
      "Share of column",
      "Share of total",
    ]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Online", "Gardens", "60", "60%", "40%"],
      ["Online", "Seed pods", "40", "40%", "26.7%"],
      ["Retail", "Gardens", "50", "100%", "33.3%"],
      ["Retail", "Seed pods", "0", "0%", "0%"],
    ]);
    expect(model.legendItems?.map((i) => [i.key, i.shape, i.colorVar])).toEqual([
      ["gardens", "rect", "var(--color-chart-1)"],
      ["pods", "rect", "var(--color-chart-2)"],
    ]);
    expect(model.readouts).toBe(true);
    expect(marimekkoChartModel({ ...CHANNELS, data: [] }, []).isEmpty).toBe(true);
  });

  it("leaves a hidden series out of the table and works the shares out again", () => {
    const model = marimekkoChartModel(
      { ...CHANNELS, seriesLabel: "Line", valueLabel: "Revenue", columnShareLabel: "Of channel" },
      ["gardens"],
    );
    expect(model.table.columns.map((c) => c.label)).toEqual([
      "Line",
      "Revenue",
      "Of channel",
      "Share of total",
    ]);
    expect(model.table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Online", "Seed pods", "40", "100%", "100%"],
      ["Retail", "Seed pods", "0", "–", "0%"],
    ]);
    expect(model.nextHidden("pods")).toBeNull();
    expect(model.nextHidden("gardens")).toEqual([]);
  });
});
