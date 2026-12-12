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
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "@ui-organized/charts-core/testing";
import {
  UioBarChart,
  UioDonutChart,
  UioComposedChart,
  UioDotChart,
  UioFunnelChart,
  UioGanttChart,
  UioHeatmapChart,
  UioLineChart,
  UioScatterChart,
  UioSparkline,
  UioWaffleChart,
  UioWaterfallChart,
} from "../../dist/fesm2022/ui-organized-angular-charts.mjs";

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
    UioHeatmapChart,
    UioWaffleChart,
    UioGanttChart,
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
