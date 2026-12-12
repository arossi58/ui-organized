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
  UioLineChart,
  UioMarimekkoChart,
  UioScatterChart,
  UioSparkline,
  UioSunburstChart,
  UioTreemapChart,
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
