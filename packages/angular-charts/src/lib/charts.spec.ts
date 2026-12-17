/**
 * The Angular charts in jsdom, from the built package.
 *
 * The spec imports `dist/`, not `src/`: the components declare their inputs
 * with `input()` and `model()`, which only the Angular compiler recognises, and
 * this suite runs on JIT with no compiler plugin (see vitest.config.ts). The
 * library's own specs patch a decorator onto every signal input instead; for
 * five components sharing an inherited base that is a second copy of every
 * input list to keep in step. ng-packagr's partial declarations are linked by
 * the JIT compiler at runtime, so the built package is exactly what ships and
 * needs no patching. CI's setup step builds every package before any test.
 */
import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { scaleLegend } from "@ui-organized/charts-core";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import {
  UioBarChart,
  UioCandlestickChart,
  UioDonutChart,
  UioComposedChart,
  UioDistributionChart,
  UioDotChart,
  UioFunnelChart,
  UioMapChart,
  UioHistogramChart,
  UioGanttChart,
  UioHeatmapChart,
  UioLineChart,
  UioNetworkChart,
  UioSankeyChart,
  UioMarimekkoChart,
  UioScatterChart,
  UioSparkline,
  UioTreeChart,
  UioWaffleChart,
  UioSunburstChart,
  UioTreemapChart,
  UioWaterfallChart,
} from "../../dist/fesm2022/ui-organized-angular-charts.mjs";

// The Download buttons load this on click; the files themselves are charts-core's to test.
const downloadChart = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("@ui-organized/charts-core/download", () => ({ downloadChart }));

beforeAll(() => installChartTestDom(window));
// Vitest has no TestBed integration of its own, so each test starts a fresh module.
afterEach(() => TestBed.resetTestingModule());

const DATA = [
  { month: "Jan", revenue: 1200, refunds: 80 },
  { month: "Feb", revenue: 1480, refunds: 95 },
  { month: "Mar", revenue: 1310, refunds: 60 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
];
const CHANNELS = [
  { channel: "Direct", visits: 30 },
  { channel: "Search", visits: 70 },
];

@Component({
  standalone: true,
  imports: [
    UioLineChart,
    UioBarChart,
    UioDonutChart,
    UioDotChart,
    UioComposedChart,
    UioScatterChart,
    UioSparkline,
    UioWaterfallChart,
    UioFunnelChart,
    UioCandlestickChart,
    UioDistributionChart,
    UioHistogramChart,
    UioHeatmapChart,
    UioWaffleChart,
    UioGanttChart,
    UioTreemapChart,
    UioSunburstChart,
    UioMarimekkoChart,
  ],
  template: `
    <figure
      uioLineChart
      id="line"
      label="Revenue"
      [data]="data"
      index="month"
      [series]="series"
      [(hiddenSeries)]="hidden"
      locale="en-US"
    ></figure>
    <figure
      uioBarChart
      id="bar"
      label="Revenue"
      [data]="data"
      index="month"
      [series]="series"
      [(view)]="view"
    ></figure>
    <figure
      uioDonutChart
      id="donut"
      label="Visits"
      [data]="channels"
      index="channel"
      value="visits"
      locale="en-US"
    ></figure>
    <figure
      uioScatterChart
      id="scatter"
      label="Revenue and refunds"
      [data]="data"
      x="revenue"
      y="refunds"
      index="month"
      locale="en-US"
    ></figure>
    <figure
      uioDotChart
      id="dot"
      label="Revenue and refunds by month"
      [data]="data"
      index="month"
      [series]="series"
      variant="dumbbell"
      locale="en-US"
    ></figure>
    <figure
      uioComposedChart
      id="composed"
      label="Revenue and refunds"
      [data]="data"
      index="month"
      [series]="composedSeries"
      locale="en-US"
    ></figure>
    <figure
      uioWaterfallChart
      id="waterfall"
      label="Operating profit"
      [data]="statement"
      index="line"
      value="amount"
      total="subtotal"
      locale="en-US"
    ></figure>
    <figure
      uioFunnelChart
      id="funnel"
      label="Sign-ups"
      [data]="signups"
      index="stage"
      value="people"
      valueLabel="People"
      locale="en-US"
    ></figure>
    <figure
      uioCandlestickChart
      id="candlestick"
      label="Share price"
      [data]="prices"
      index="day"
      locale="en-US"
    ></figure>
    <figure
      uioDistributionChart
      id="distribution"
      label="Ticket waits"
      [data]="waits"
      index="day"
      value="minutes"
      locale="en-US"
    ></figure>
    <figure
      uioHistogramChart
      id="histogram"
      label="Order values"
      [data]="orders"
      value="value"
      group="channel"
      [bins]="{ width: 10 }"
      locale="en-US"
    ></figure>
    <figure
      uioHeatmapChart
      id="heatmap"
      label="Visits by day"
      [data]="visits"
      x="slot"
      y="day"
      value="visits"
      yLabel="Day"
      valueLabel="Visits"
      colorScale="diverging"
      locale="en-US"
    ></figure>
    <figure
      uioWaffleChart
      id="waffle"
      label="Members by plan"
      [data]="plans"
      index="plan"
      value="members"
      locale="en-US"
    ></figure>
    <figure
      uioGanttChart
      id="gantt"
      label="Release plan"
      [data]="plan"
      index="task"
      start="start"
      end="end"
      group="team"
      groupLabel="Team"
      [references]="today"
      locale="en-US"
    ></figure>
    <figure
      uioTreemapChart
      id="treemap"
      label="Spend by team"
      [data]="budget"
      index="team"
      value="spend"
      valueLabel="Spend"
      locale="en-US"
    ></figure>
    <figure
      uioMarimekkoChart
      id="marimekko"
      label="Revenue by channel"
      [data]="channelRevenue"
      index="channel"
      [series]="lines"
      locale="en-US"
    ></figure>
    <figure
      uioSunburstChart
      id="sunburst"
      label="Spend by team"
      [data]="budget"
      index="team"
      value="spend"
      valueLabel="Spend"
      locale="en-US"
    ></figure>
    <div uioSparkline label="Revenue" [data]="data" value="revenue" locale="en-US"></div>
  `,
})
class Host {
  data = DATA;
  series = SERIES;
  composedSeries = [
    { key: "revenue", label: "Revenue", type: "bar" as const },
    { key: "refunds", label: "Refunds", type: "line" as const, axis: "secondary" as const },
  ];
  channels = CHANNELS;
  statement = [
    { line: "Revenue", amount: 520 },
    { line: "Costs", amount: -210 },
    { line: "Profit", subtotal: true },
  ];
  signups = [
    { stage: "Visited", people: 2_000 },
    { stage: "Signed up", people: 500 },
    { stage: "Paid", people: 100 },
  ];
  prices = [
    { day: "Mar 2", open: 100, high: 104, low: 99, close: 103 },
    { day: "Mar 3", open: 103, high: 105, low: 97, close: 98 },
    { day: "Mar 4", open: 98, high: null, low: 96, close: 99 },
  ];
  waits = [
    ...[12, 14, 15, 15, 16, 18, 19, 21, 22, 48].map((minutes) => ({ day: "Mon", minutes })),
    ...[8, 9, 11, 12, 12, 13, 15, 16].map((minutes) => ({ day: "Tue", minutes })),
  ];
  orders = [5, 12, 14, 18, 23, 25, 27, 31, 33, 38, 44, 52].map((value, i) => ({
    value,
    channel: i % 2 ? "Store" : "Web",
  }));
  visits = [
    { day: "Mon", slot: "Morning", visits: -40 },
    { day: "Mon", slot: "Evening", visits: 10 },
    { day: "Tue", slot: "Morning", visits: null },
  ];
  plans = [
    { plan: "Annual", members: 2 },
    { plan: "Monthly", members: 1 },
  ];
  plan = [
    { task: "Research", start: new Date(2026, 2, 2), end: new Date(2026, 2, 6), team: "Design" },
    { task: "Build", start: new Date(2026, 2, 9), end: new Date(2026, 2, 23), team: "Engineering" },
  ];
  today = [{ label: "Today", value: new Date(2026, 2, 12) }];
  budget = [
    { team: "Engineering" },
    { team: "Platform", parent: "Engineering", spend: 40 },
    { team: "Product", parent: "Engineering", spend: 30 },
    { team: "Sales", spend: 30 },
  ];
  channelRevenue = [
    { channel: "Online", gardens: 60, pods: 40 },
    { channel: "Retail", gardens: 50, pods: 0 },
  ];
  lines = [
    { key: "gardens", label: "Gardens" },
    { key: "pods", label: "Seed pods" },
  ];
  hidden = signal<readonly string[] | undefined>(undefined);
  view = signal<"chart" | "table" | undefined>(undefined);
}

async function render() {
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [provideZonelessChangeDetection()],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise((r) => setTimeout(r, 50));
  return fixture;
}
const lineColours = (el: Element) =>
  [...el.querySelectorAll('path[class*="-linePath"]')].map((p) => p.getAttribute("stroke"));

describe("angular charts", () => {
  it("render the frame and draw every chart after the first render", async () => {
    const fixture = await render();
    const root = fixture.nativeElement as HTMLElement;
    const line = root.querySelector("#line")!;
    expect(line.classList.contains("chart")).toBe(true);
    expect(line.getAttribute("data-view")).toBe("chart");
    expect(line.querySelector("figcaption .chart__label")!.textContent).toBe("Revenue");
    expect(
      [...line.querySelectorAll(".chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Revenue", "Refunds"]);
    expect(lineColours(line)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    expect(root.querySelectorAll('#donut path[class*="-segment"]')).toHaveLength(2);
    expect(
      root.querySelectorAll('#scatter g[class*="-point"]:not([class*="-point-group"])'),
    ).toHaveLength(3);
    expect(
      [...root.querySelectorAll("#scatter .chart__table tbody th")].map((th) => th.textContent),
    ).toEqual(["Jan", "Feb", "Mar"]);
    expect(root.querySelectorAll("#dot .chart__dot-row")).toHaveLength(3);
    expect(root.querySelectorAll("#dot .chart__dot-connector")).toHaveLength(3);
    expect(root.querySelectorAll('#composed [class*="-barGroup"]')).toHaveLength(3);
    expect(root.querySelector("#composed .chart__axis-right")).not.toBeNull();
    expect(
      [...root.querySelectorAll("#composed .chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Revenue", "Refunds (right axis)"]);
    expect(root.querySelectorAll("#waterfall .chart__waterfall-step")).toHaveLength(3);
    expect(root.querySelectorAll("#waterfall .chart__waterfall-connector")).toHaveLength(2);
    expect(
      [...root.querySelectorAll("#waterfall .chart__value-label")].map((t) => t.textContent),
    ).toEqual(["+520", "-210", "310"]);
    expect(
      [...root.querySelectorAll("#waterfall .chart__table tbody td")].map((td) => td.textContent),
    ).toEqual(["+520", "520", "-210", "310", "–", "310"]);
    expect(root.querySelectorAll("#funnel .chart__funnel-bar")).toHaveLength(3);
    expect(root.querySelectorAll("#funnel .chart__legend-item")).toHaveLength(0);
    expect(
      [...root.querySelectorAll("#funnel .chart__value-label")].map((t) => t.textContent),
    ).toEqual(["2,000", "500", "100"]);
    expect(
      [...root.querySelectorAll("#funnel .chart__funnel-rate")].map((t) => t.textContent),
    ).toEqual(["25%", "20%"]);
    expect(
      [...root.querySelectorAll("#funnel .chart__table tbody td")].map((td) => td.textContent),
    ).toEqual(["2,000", "–", "100%", "500", "25%", "25%", "100", "20%", "5%"]);
    expect(root.querySelectorAll("#candlestick .chart__candle")).toHaveLength(2);
    expect(
      [...root.querySelectorAll("#candlestick .chart__legend-item .chart__key")].map(
        (k) => k.className,
      ),
    ).toEqual(["chart__key chart__key--hollow", "chart__key chart__key--rect"]);
    expect(
      [...root.querySelectorAll("#candlestick .chart__table tbody td")].map((td) => td.textContent),
    ).toEqual(["100", "104", "99", "103", "103", "105", "97", "98", "–", "–", "–", "–"]);
    expect(root.querySelectorAll("#distribution .chart__distribution-box")).toHaveLength(2);
    expect(root.querySelectorAll("#distribution .chart__distribution-outlier")).toHaveLength(1);
    expect(root.querySelectorAll("#distribution .chart__legend-item")).toHaveLength(0);
    expect(
      [...root.querySelectorAll("#distribution .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Mon", "10", "12", "15", "17", "20.5", "48", "1"],
      ["Tue", "8", "8", "10.5", "12", "13.5", "16", "0"],
    ]);
    expect(root.querySelectorAll("#histogram .chart__histogram-bin")).toHaveLength(6);
    expect(root.querySelectorAll("#histogram .chart__histogram-bar")).toHaveLength(9);
    expect(root.querySelectorAll("#histogram .chart__legend-item")).toHaveLength(2);
    expect(
      [...root.querySelectorAll("#histogram .chart__table tbody tr")]
        .slice(0, 2)
        .map((tr) => [...tr.children].map((c) => c.textContent)),
    ).toEqual([
      ["0–10", "1", "0"],
      ["10–20", "1", "2"],
    ]);
    expect(root.querySelectorAll("#treemap .chart__treemap-tile")).toHaveLength(3);
    expect(
      [...root.querySelectorAll("#treemap .chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Engineering", "Sales"]);
    expect(
      [...root.querySelectorAll("#treemap .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Engineering", "–", "70", "–", "70%"],
      ["Platform", "Engineering", "40", "57.1%", "40%"],
      ["Product", "Engineering", "30", "42.9%", "30%"],
      ["Sales", "–", "30", "–", "30%"],
    ]);
    expect(root.querySelectorAll("#marimekko .chart__marimekko-cell")).toHaveLength(3);
    expect(
      [...root.querySelectorAll("#marimekko .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Online", "Gardens", "60", "60%", "40%"],
      ["Online", "Seed pods", "40", "40%", "26.7%"],
      ["Retail", "Gardens", "50", "100%", "33.3%"],
      ["Retail", "Seed pods", "0", "0%", "0%"],
    ]);
    expect(root.querySelectorAll("#sunburst .chart__sunburst-arc")).toHaveLength(4);
    expect(
      [...root.querySelectorAll("#sunburst .chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Engineering", "Sales"]);
    expect(
      [...root.querySelectorAll("#sunburst .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Engineering", "–", "70", "–", "70%"],
      ["Platform", "Engineering", "40", "57.1%", "40%"],
      ["Product", "Engineering", "30", "42.9%", "30%"],
      ["Sales", "–", "30", "–", "30%"],
    ]);
    expect(root.querySelector(".sparkline")!.getAttribute("aria-label")).toBe(
      "Revenue, rising from 1,200 to 1,310 over 3 points",
    );
    expect(root.querySelectorAll("#heatmap .chart__cell")).toHaveLength(4);
    expect(root.querySelectorAll("#heatmap .chart__cell-fill--empty")).toHaveLength(2);
    expect(
      [...root.querySelectorAll("#heatmap .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent?.trim()),
      ),
    ).toEqual([
      ["Mon", "-40", "10"],
      ["Tue", "–", "–"],
    ]);
    // Only a graded-colour chart has a scale legend: the heatmap's, diverging about 0.
    const scales = root.querySelectorAll(".chart__scale");
    expect(scales).toHaveLength(1);
    const scale = root.querySelector("#heatmap .chart__controls > .chart__scale")!;
    expect(scale.className).toBe("chart__scale chart__scale--diverging");
    expect(scale.querySelector(".chart__scale-label")!.textContent).toBe("Visits");
    expect(
      [
        ...scale.querySelectorAll(".chart__scale-low, .chart__scale-middle, .chart__scale-high"),
      ].map((e) => e.textContent),
    ).toEqual(["-40", "0", "40"]);
    const ramp = scale.querySelector(".chart__scale-ramp")!;
    expect(ramp.getAttribute("aria-hidden")).toBe("true");
    expect(
      [...ramp.querySelectorAll<HTMLElement>(".chart__scale-step")].map((step) =>
        step.style.getPropertyValue("--chart-key-color"),
      ),
    ).toHaveLength(9);
    // Two thirds and a third of a hundred squares, the spare one to the larger part.
    const squares = [...root.querySelectorAll("#waffle .chart__waffle-cell .chart__cell-fill")];
    expect(squares).toHaveLength(100);
    expect(squares.filter((s) => s.getAttribute("fill") === "var(--color-chart-1)")).toHaveLength(
      67,
    );
    expect(
      [...root.querySelectorAll("#waffle .chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Annual", "Monthly"]);
    expect(
      [...root.querySelectorAll("#waffle .chart__table tbody td")].map((td) => td.textContent),
    ).toEqual(["2", "66.7%", "1", "33.3%"]);
    // A bar per task in its group's colour, the groups legended, and each task's times tabled.
    const bars = [...root.querySelectorAll<SVGElement>("#gantt .chart__gantt-bar rect")];
    expect(bars.map((b) => b.style.fill)).toEqual(["var(--color-chart-1)", "var(--color-chart-2)"]);
    expect(
      [...root.querySelectorAll("#gantt .chart__legend-item")].map((b) => b.textContent?.trim()),
    ).toEqual(["Design", "Engineering"]);
    expect(
      [...root.querySelectorAll("#gantt .chart__table thead th")].map((th) => th.textContent),
    ).toEqual(["task", "Team", "Start", "End", "Duration"]);
    expect(
      [...root.querySelectorAll("#gantt .chart__table tbody td")].map((td) => td.textContent),
    ).toEqual([
      "Design",
      "Mar 2, 2026",
      "Mar 6, 2026",
      "4 days",
      "Engineering",
      "Mar 9, 2026",
      "Mar 23, 2026",
      "14 days",
    ]);
  });

  it("hide a series through [(hiddenSeries)] and keep the other's colour", async () => {
    const fixture = await render();
    const line = (fixture.nativeElement as HTMLElement).querySelector("#line")!;
    line.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="revenue"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(fixture.componentInstance.hidden()).toEqual(["revenue"]);
    expect(lineColours(line)).toEqual(["var(--color-chart-2)"]);
  });

  it("hide a treemap's branch from its legend, and give shares of what is left", async () => {
    const fixture = await render();
    const treemap = (fixture.nativeElement as HTMLElement).querySelector("#treemap")!;
    treemap.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Sales"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(treemap.querySelectorAll(".chart__treemap-tile")).toHaveLength(2);
    expect(
      [...treemap.querySelectorAll(".chart__table tbody tr")].map(
        (tr) => tr.lastElementChild!.textContent,
      ),
    ).toEqual(["100%", "57.1%", "42.9%"]);
  });
  it("hide a sunburst's branch from its legend, and give shares of what is left", async () => {
    const fixture = await render();
    const sunburst = (fixture.nativeElement as HTMLElement).querySelector("#sunburst")!;
    sunburst.querySelector<HTMLButtonElement>('.chart__legend-item[data-series="Sales"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(sunburst.querySelectorAll(".chart__sunburst-arc")).toHaveLength(3);
    expect(
      [...sunburst.querySelectorAll(".chart__table tbody tr")].map(
        (tr) => tr.lastElementChild!.textContent,
      ),
    ).toEqual(["100%", "57.1%", "42.9%"]);
  });
  it("hide a marimekko's series from its legend, and lay the columns out again", async () => {
    const fixture = await render();
    const marimekko = (fixture.nativeElement as HTMLElement).querySelector("#marimekko")!;
    marimekko
      .querySelector<HTMLButtonElement>('.chart__legend-item[data-series="gardens"]')!
      .click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(marimekko.querySelectorAll(".chart__marimekko-cell")).toHaveLength(1);
    expect(
      [...marimekko.querySelectorAll(".chart__table tbody tr")].map(
        (tr) => tr.lastElementChild!.textContent,
      ),
    ).toEqual(["100%", "0%"]);
  });

  it("toggle the table through [(view)]", async () => {
    const fixture = await render();
    const bar = (fixture.nativeElement as HTMLElement).querySelector("#bar")!;
    bar.querySelector<HTMLButtonElement>(".chart__view-toggle")!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.view()).toBe("table");
    expect(bar.getAttribute("data-view")).toBe("table");
  });
});

@Component({
  standalone: true,
  imports: [UioBarChart, UioScatterChart],
  template: `
    <figure
      uioBarChart
      id="bar"
      label="Revenue"
      [data]="data"
      index="month"
      [series]="series"
      [textSize]="textSize()"
    ></figure>
    <figure
      uioScatterChart
      id="scatter"
      label="Revenue and refunds"
      [data]="data"
      x="revenue"
      y="refunds"
      size="refunds"
      textSize="lg"
    ></figure>
  `,
})
class TextSizeHost {
  data = DATA;
  series = SERIES;
  textSize = signal<"sm" | "md" | "lg">("md");
}

describe("textSize", () => {
  it("adds a class only for a size other than the default, and follows the input", async () => {
    TestBed.configureTestingModule({
      imports: [TextSizeHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(TextSizeHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const bar = root.querySelector("#bar")!;
    expect(bar.className).toBe("chart chart--bar");
    fixture.componentInstance.textSize.set("sm");
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.className).toBe("chart chart--bar chart--text-sm");
    // ScatterChart's own `size`, the field that sizes its bubbles, is untouched.
    expect(root.querySelector("#scatter")!.className).toBe("chart chart--scatter chart--text-lg");
    expect(
      [...root.querySelectorAll("#scatter .chart__table thead th")].map((th) =>
        th.textContent?.trim(),
      ),
    ).toContain("refunds");
  });
});

@Component({
  standalone: true,
  imports: [UioBarChart, UioDonutChart],
  template: `
    <figure
      uioBarChart
      id="bar"
      label="Revenue"
      [data]="data"
      index="month"
      [series]="series"
      [palette]="palette()"
    ></figure>
    <figure
      uioDonutChart
      id="donut"
      label="Visits"
      [data]="visits"
      index="channel"
      value="visits"
      palette="brand"
    ></figure>
  `,
})
class PaletteHost {
  data = DATA;
  series = SERIES;
  visits = ["Direct", "Search", "Social", "Email", "Referral", "Display"].map((channel, i) => ({
    channel,
    visits: 60 - i * 10,
  }));
  palette = signal<"categorical" | "brand">("categorical");
}

describe("palette", () => {
  it("marks the figure for the brand palette, follows the input, and folds a branded donut past its fourth slice", async () => {
    TestBed.configureTestingModule({
      imports: [PaletteHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(PaletteHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const bar = root.querySelector("#bar")!;
    expect(bar.className).toBe("chart chart--bar");
    fixture.componentInstance.palette.set("brand");
    fixture.detectChanges();
    await fixture.whenStable();
    expect(bar.className).toBe("chart chart--bar chart--palette-brand");
    expect(
      [...root.querySelectorAll("#donut .chart__table tbody th")].map((th) =>
        th.textContent?.trim(),
      ),
    ).toEqual(["Direct", "Search", "Social", "Other"]);
  });
});

@Component({
  standalone: true,
  imports: [UioLineChart, UioDonutChart],
  template: `
    <figure
      uioLineChart
      id="plain"
      label="Revenue"
      [data]="data"
      index="month"
      [series]="series"
    ></figure>
    <figure
      uioLineChart
      id="line"
      label="Revenue by month"
      [data]="data"
      index="month"
      [series]="series"
      exportable
    ></figure>
    <figure
      uioDonutChart
      id="donut"
      label="Visits"
      [data]="visits"
      index="channel"
      value="visits"
      [tableToggle]="false"
      exportable
      exportFilename="visits-q1"
      exportLabel="Herunterladen"
      exportSvgLabel="Als SVG"
      exportPngLabel="Als PNG"
    ></figure>
  `,
})
class ExportHost {
  data = DATA;
  series = SERIES;
  visits = CHANNELS;
}

describe("exportable", () => {
  it("adds a named Download group after the table toggle only when asked, and saves the figure on click", async () => {
    downloadChart.mockClear();
    TestBed.configureTestingModule({
      imports: [ExportHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(ExportHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("#plain .chart__export")).toBeNull();

    const line = root.querySelector("#line")!;
    const group = line.querySelector(".chart__controls")!.lastElementChild!;
    expect(group.className).toBe("chart__export");
    expect(group.getAttribute("role")).toBe("group");
    expect(group.getAttribute("aria-label")).toBe("Download");
    expect(group.previousElementSibling!.className).toBe("chart__view-toggle");
    const [svg, png] = [...group.querySelectorAll("button")];
    expect([svg!.textContent, png!.textContent]).toEqual(["SVG", "PNG"]);
    svg!.click();
    await vi.waitFor(() => expect(downloadChart).toHaveBeenCalledTimes(1));
    png!.click();
    await vi.waitFor(() => expect(downloadChart).toHaveBeenCalledTimes(2));
    expect(downloadChart.mock.calls).toEqual([
      [line, "svg", undefined],
      [line, "png", undefined],
    ]);

    const donut = root.querySelector("#donut")!;
    const named = donut.querySelector(".chart__export")!;
    expect(named.getAttribute("aria-label")).toBe("Herunterladen");
    expect([...named.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Als SVG",
      "Als PNG",
    ]);
    named.querySelector("button")!.click();
    await vi.waitFor(() => expect(downloadChart).toHaveBeenCalledWith(donut, "svg", "visits-q1"));
  });
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month, i) => ({
  month,
  revenue: 1000 + i * 100,
  open: 10 + i,
  high: 14 + i,
  low: 8 + i,
  close: 12 + i,
}));

@Component({
  standalone: true,
  imports: [UioLineChart, UioBarChart, UioComposedChart, UioCandlestickChart],
  template: `
    <figure
      uioLineChart
      id="line"
      label="Revenue"
      [data]="months"
      index="month"
      [series]="series"
      zoom
      [(zoomRange)]="range"
      (zoomRangeChange)="asked.push($event)"
    ></figure>
    <figure
      uioComposedChart
      id="composed"
      label="Revenue"
      [data]="months"
      index="month"
      [series]="composed"
      zoom
      [defaultZoomRange]="span"
      zoomResetLabel="Show all"
    ></figure>
    <figure
      uioCandlestickChart
      id="candles"
      label="Price"
      [data]="months"
      index="month"
      zoom
      [defaultZoomRange]="span"
    ></figure>
    <figure
      uioBarChart
      id="bars"
      label="Revenue"
      [data]="months"
      index="month"
      [series]="series"
      orientation="horizontal"
      zoom
      [defaultZoomRange]="span"
    ></figure>
  `,
})
class ZoomHost {
  months = MONTHS;
  series = SERIES.slice(0, 1);
  composed = [{ key: "revenue", label: "Revenue", type: "bar" as const }];
  span = { from: "Mar", to: "May" };
  range = signal<{ from: unknown; to: unknown } | null>({ from: "Feb", to: "Apr" });
  asked: unknown[] = [];
}

describe("zoom", () => {
  it("draws a range over a brush strip, follows [(zoomRange)], keeps every row, and resets", async () => {
    TestBed.configureTestingModule({
      imports: [ZoomHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(ZoomHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    for (let i = 0; i < 120 && root.querySelectorAll(".chart__zoom-view svg").length < 3; i++) {
      await new Promise((r) => setTimeout(r, 25));
    }
    const plot = (id: string) => root.querySelector<HTMLElement>(`#${id} .chart__plot`)!;
    const reset = (id: string) =>
      root.querySelector<HTMLButtonElement>(`#${id} .chart__zoom-reset`);
    const line = root.querySelector<HTMLElement>("#line")!;
    expect(line.style.getPropertyValue("--chart-height")).toBe("288px");
    expect(plot("line").getAttribute("data-zoom-span")).toBe("1-3");
    expect(plot("line").querySelector(".chart__brush svg")).not.toBeNull();
    expect(line.querySelectorAll(".chart__table tbody tr")).toHaveLength(6);
    expect(line.querySelector(".chart__stage [hidden]")!.textContent).toMatch(/Plus and minus/);
    expect(reset("line")!.textContent!.trim()).toBe("Reset zoom");
    expect(plot("composed").getAttribute("data-zoom-span")).toBe("2-4");
    expect(reset("composed")!.textContent!.trim()).toBe("Show all");
    expect(plot("candles").getAttribute("data-zoom-span")).toBe("2-4");
    expect(plot("bars").querySelector(".chart__brush")).toBeNull();
    expect(reset("bars")).toBeNull();

    // A key asks for a range, which the binding takes and the plot draws.
    line
      .querySelector(".chart__focus")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "-", bubbles: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.asked).toHaveLength(1);
    expect(fixture.componentInstance.range()).toEqual(fixture.componentInstance.asked[0]);
    expect(plot("line").getAttribute("data-zoom-span")).not.toBe("1-3");

    reset("line")!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.range()).toBeNull();
    expect(reset("line")).toBeNull();
    expect(plot("line").getAttribute("data-zoom-span")).toBe("0-5");
    expect(document.activeElement?.className).toBe("chart__focus");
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

@Component({
  standalone: true,
  imports: [UioMapChart],
  template: `
    <figure
      uioMapChart
      label="Visits"
      [topology]="topology"
      [data]="data"
      index="region"
      value="visits"
      valueLabel="Visits"
      locale="en-US"
    ></figure>
  `,
})
class MapHost {
  topology = BOXES;
  data = [
    { region: "A", visits: 10 },
    { region: "B", visits: 40 },
  ];
}

describe("UioMapChart", () => {
  it("fills each area by its value and tables each row by its area's name", async () => {
    TestBed.configureTestingModule({
      imports: [MapHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(MapHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("figure")?.classList.contains("chart--map")).toBe(true);
    const areas = [...root.querySelectorAll<SVGPathElement>(".chart__map-area")];
    expect(areas).toHaveLength(2);
    expect(areas[1]!.style.fill).toContain("--color-chart-seq-7,");
    expect(root.querySelectorAll(".chart__map-graticule")).toHaveLength(1);
    expect(root.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    expect(
      [...root.querySelectorAll(".chart__table tbody tr")].map((tr) => tr.textContent),
    ).toEqual(["Alpha10", "Beta40"]);
  });

  it("keys the areas with the scale legend: its label and ends as text, its ramp hidden", async () => {
    TestBed.configureTestingModule({
      imports: [MapHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(MapHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const scale = root.querySelector(".chart__controls > .chart__scale")!;
    expect(scale.className).toBe("chart__scale chart__scale--sequential");
    expect(scale.querySelector(".chart__scale-label")!.textContent).toBe("Visits");
    const ends = scale.querySelectorAll(
      ".chart__scale-low, .chart__scale-middle, .chart__scale-high",
    );
    expect([...ends].map((e) => e.textContent)).toEqual(["10", "40"]);
    const ramp = scale.querySelector(".chart__scale-ramp")!;
    expect(ramp.getAttribute("aria-hidden")).toBe("true");
    const steps = [...ramp.querySelectorAll<HTMLElement>(".chart__scale-step")];
    expect(steps.map((s) => s.style.getPropertyValue("--chart-key-color"))).toEqual(
      scaleLegend("sequential", "", [0, 1], String).colors,
    );
  });
});

/**
 * A hexbin scatter, on a host of its own: the first chart here with a scale
 * legend, so its markup is checked with it.
 */
@Component({
  standalone: true,
  imports: [UioScatterChart],
  template: `
    <figure
      uioScatterChart
      id="hexbin"
      label="Points"
      [data]="points"
      x="x"
      y="y"
      group="group"
      variant="hexbin"
      [hexbinColumns]="4"
      countLabel="Points"
      locale="en-US"
    ></figure>
  `,
})
class HexbinHost {
  points = Array.from({ length: 60 }, (_, i) => ({
    x: (i * 37) % 100,
    y: ((i * 53) % 61) + (i % 7),
    group: i % 2 ? "A" : "B",
  }));
}

describe("angular hexbin scatter", () => {
  it("counts points into hexagons, and keys their scale where the legend goes", async () => {
    TestBed.configureTestingModule({
      imports: [HexbinHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(HexbinHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    const hexagons = root.querySelectorAll(".chart__hexagon");
    const rows = root.querySelectorAll(".chart__table tbody tr");
    expect(hexagons.length).toBeGreaterThan(3);
    expect(rows).toHaveLength(hexagons.length);
    expect(root.querySelectorAll(".chart__legend-item")).toHaveLength(0);
    const scale = root.querySelector(".chart__controls > .chart__scale")!;
    expect(scale.className).toBe("chart__scale chart__scale--sequential");
    expect(scale.querySelector(".chart__scale-label")!.textContent).toBe("Points");
    expect(scale.querySelector(".chart__scale-ramp")!.getAttribute("aria-hidden")).toBe("true");
    expect(scale.querySelectorAll(".chart__scale-step")).toHaveLength(7);
    expect(scale.querySelector(".chart__scale-middle")).toBeNull();
    const total = [...rows].reduce((n, tr) => n + Number(tr.lastElementChild!.textContent), 0);
    expect(Number(scale.querySelector(".chart__scale-high")!.textContent)).toBeLessThanOrEqual(
      total,
    );
  });
});

@Component({
  standalone: true,
  imports: [UioSankeyChart],
  template: `
    <figure
      uioSankeyChart
      id="sankey"
      label="Visits"
      [data]="visits"
      source="from"
      target="to"
      value="visits"
      sourceLabel="From"
      targetLabel="To"
      valueLabel="Visits"
      locale="en-US"
    ></figure>
  `,
})
class SankeyHost {
  visits = [
    { from: "Search", to: "Product page", visits: 1_200 },
    { from: "Social", to: "Product page", visits: 300 },
    { from: "Product page", to: "Checkout", visits: 450 },
  ];
}

describe("UioSankeyChart", () => {
  it("draws a node per name and a flow per row, and tables each flow", async () => {
    TestBed.configureTestingModule({
      imports: [SankeyHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(SankeyHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("#sankey")!.classList.contains("chart--sankey")).toBe(true);
    expect(root.querySelectorAll("#sankey .chart__sankey-node")).toHaveLength(4);
    expect(root.querySelectorAll("#sankey .chart__sankey-link")).toHaveLength(3);
    expect(root.querySelectorAll("#sankey .chart__legend-item")).toHaveLength(0);
    expect(
      [...root.querySelectorAll("#sankey .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Search", "Product page", "1,200"],
      ["Social", "Product page", "300"],
      ["Product page", "Checkout", "450"],
    ]);
  });
});

@Component({
  standalone: true,
  imports: [UioTreeChart],
  template: `
    <figure
      uioTreeChart
      id="tree"
      label="Teams"
      [data]="teams"
      index="team"
      parent="lead"
      value="people"
      parentLabel="Reports to"
      locale="en-US"
    ></figure>
    <figure
      uioTreeChart
      id="org"
      label="Teams"
      [data]="teams"
      index="team"
      parent="lead"
      orientation="vertical"
    ></figure>
  `,
})
class TreeHost {
  teams = [
    { team: "Design systems" },
    { team: "Platform", lead: "Design systems", people: 5 },
    { team: "Tokens", lead: "Platform", people: 3 },
    { team: "Docs", lead: "Design systems", people: 2 },
  ];
}

describe("UioTreeChart", () => {
  it("draws a tree's dots and an org chart's boxes, and tables the nodes depth first", async () => {
    TestBed.configureTestingModule({
      imports: [TreeHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(TreeHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("#tree")!.classList.contains("chart--tree")).toBe(true);
    expect(root.querySelectorAll("#tree .chart__tree-dot")).toHaveLength(4);
    expect(root.querySelectorAll("#tree .chart__tree-link")).toHaveLength(3);
    expect(root.querySelectorAll("#tree .chart__legend-item")).toHaveLength(0);
    expect(
      [...root.querySelectorAll("#tree .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Design systems", "–", "1", "7"],
      ["Platform", "Design systems", "2", "5"],
      ["Tokens", "Platform", "3", "3"],
      ["Docs", "Design systems", "2", "2"],
    ]);
    expect(root.querySelectorAll("#org .chart__tree-box")).toHaveLength(4);
    expect(root.querySelectorAll("#org .chart__tree-dot")).toHaveLength(0);
  });
});

@Component({
  standalone: true,
  imports: [UioNetworkChart],
  template: `
    <figure
      uioNetworkChart
      id="network"
      label="Reviews"
      [data]="people"
      [links]="reviews"
      index="name"
      group="team"
      source="from"
      target="to"
      value="reviews"
      locale="en-US"
      [(hiddenSeries)]="hidden"
    ></figure>
  `,
})
class NetworkHost {
  people = [
    { name: "Vinny", team: "Design" },
    { name: "Tony", team: "Engineering" },
    { name: "Carmela", team: "Engineering" },
    { name: "Paulie", team: "Docs" },
  ];
  reviews = [
    { from: "Vinny", to: "Tony", reviews: 12 },
    { from: "Tony", to: "Carmela", reviews: 4 },
    { from: "Carmela", to: "Paulie", reviews: 2 },
  ];
  hidden = signal<readonly string[]>([]);
}

describe("UioNetworkChart", () => {
  it("draws a dot per node in its group's colour, tables the nodes, and hides a group", async () => {
    TestBed.configureTestingModule({
      imports: [NetworkHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(NetworkHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector("#network")!.classList.contains("chart--network")).toBe(true);
    expect(
      [...root.querySelectorAll<SVGElement>("#network .chart__network-dot")].map(
        (d) => d.style.fill,
      ),
    ).toEqual([
      "var(--color-chart-1)",
      "var(--color-chart-2)",
      "var(--color-chart-2)",
      "var(--color-chart-3)",
    ]);
    expect(root.querySelectorAll("#network .chart__network-link")).toHaveLength(3);
    expect(
      [...root.querySelectorAll("#network .chart__table tbody tr")].map((tr) =>
        [...tr.children].map((c) => c.textContent),
      ),
    ).toEqual([
      ["Vinny", "Design", "1", "Tony (12)"],
      ["Tony", "Engineering", "2", "Vinny (12), Carmela (4)"],
      ["Carmela", "Engineering", "2", "Tony (4), Paulie (2)"],
      ["Paulie", "Docs", "1", "Carmela (2)"],
    ]);
    root
      .querySelector<HTMLButtonElement>('#network .chart__legend-item[data-series="Docs"]')!
      .click();
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    expect(fixture.componentInstance.hidden()).toEqual(["Docs"]);
    expect(root.querySelectorAll("#network .chart__network-dot")).toHaveLength(3);
    expect(root.querySelectorAll("#network .chart__network-link")).toHaveLength(2);
  });
});

@Component({
  standalone: true,
  imports: [UioLineChart, UioBarChart, UioCandlestickChart, UioComposedChart],
  template: `
    <figure
      uioLineChart
      id="line"
      label="A"
      [data]="data"
      index="month"
      [series]="series"
      [syncId]="id()"
    ></figure>
    <figure
      uioBarChart
      id="bars"
      label="B"
      [data]="data"
      index="month"
      [series]="series"
      [syncId]="'m'"
    ></figure>
    <figure
      uioCandlestickChart
      id="candle"
      label="C"
      [data]="candles"
      index="month"
      [syncId]="'m'"
    ></figure>
    <figure
      uioComposedChart
      id="composed"
      label="D"
      [data]="data"
      index="month"
      [series]="composed"
      [syncId]="'m'"
    ></figure>
    <figure uioBarChart id="alone" label="E" [data]="data" index="month" [series]="series"></figure>
  `,
})
class SyncHost {
  data = DATA;
  series = SERIES;
  composed = [{ key: "revenue", label: "Revenue", type: "bar" as const }];
  candles = [
    { month: "Feb", open: 1, high: 4, low: 0, close: 3 },
    { month: "Mar", open: 3, high: 5, low: 2, close: 2 },
  ];
  id = signal<string | undefined>("m");
}

describe("syncId", () => {
  const step = (figure: Element, key: string) =>
    figure
      .querySelector(".chart__focus")!
      .dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const active = (figure: Element) => figure.querySelectorAll(".chart__mark--active").length;

  it("links the cursors of the charts that share it, and lets one go when its id changes", async () => {
    TestBed.configureTestingModule({
      imports: [SyncHost],
      providers: [provideZonelessChangeDetection()],
    });
    const fixture = TestBed.createComponent(SyncHost);
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r, 50));
    const root = fixture.nativeElement as HTMLElement;
    const [line, bars, candle, composed, alone] = [
      "line",
      "bars",
      "candle",
      "composed",
      "alone",
    ].map((id) => root.querySelector(`#${id}`)!);
    expect(line!.hasAttribute("syncid")).toBe(false);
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
    step(composed!, "Escape");
    fixture.componentInstance.id.set(undefined);
    fixture.detectChanges();
    await fixture.whenStable();
    step(line!, "ArrowRight");
    expect(active(bars!)).toBe(0);
  });
});
