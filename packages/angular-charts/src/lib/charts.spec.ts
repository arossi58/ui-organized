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
  UioLineChart,
  UioScatterChart,
  UioSparkline,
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
    UioCandlestickChart,
    UioDistributionChart,
    UioHistogramChart,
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
    expect(root.querySelector(".sparkline")!.getAttribute("aria-label")).toBe(
      "Revenue, rising from 1,200 to 1,310 over 3 points",
    );
    // Only a graded-colour chart has a scale legend; its markup is checked with the heatmap's.
    expect(root.querySelector(".chart__scale")).toBeNull();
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
