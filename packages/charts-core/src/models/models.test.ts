/**
 * The chart models, which every adapter renders from.
 *
 * Each adapter's own suite checks that its frame shows what a model holds;
 * these check what the models hold, once for all four.
 */
import { describe, expect, it } from "vitest";
import { composedChartModel, type ComposedChartInput } from "./composed.js";
import { donutChartModel } from "./donut.js";
import { divColorVar, seqColorVar } from "../scales.js";
import { dotChartModel, type DotChartInput } from "./dot.js";
import { funnelChartModel, type FunnelChartInput } from "./funnel.js";
import { ganttChartModel, GANTT_ROW_HEIGHT, type GanttChartInput } from "./gantt.js";
import { heatmapChartModel, type HeatmapChartInput } from "./heatmap.js";
import { scatterChartModel, type ScatterChartInput } from "./scatter.js";
import { sparklineModel } from "./sparkline.js";
import { waffleChartModel, type WaffleChartInput } from "./waffle.js";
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
