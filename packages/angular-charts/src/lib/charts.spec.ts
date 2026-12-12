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
  UioNetworkChart,
  UioSankeyChart,
  UioScatterChart,
  UioSparkline,
  UioTreeChart,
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
    { name: "Ada", team: "Design" },
    { name: "Ben", team: "Engineering" },
    { name: "Cy", team: "Engineering" },
    { name: "Dee", team: "Docs" },
  ];
  reviews = [
    { from: "Ada", to: "Ben", reviews: 12 },
    { from: "Ben", to: "Cy", reviews: 4 },
    { from: "Cy", to: "Dee", reviews: 2 },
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
      ["Ada", "Design", "1", "Ben (12)"],
      ["Ben", "Engineering", "2", "Ada (12), Cy (4)"],
      ["Cy", "Engineering", "2", "Ben (4), Dee (2)"],
      ["Dee", "Docs", "1", "Cy (2)"],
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
