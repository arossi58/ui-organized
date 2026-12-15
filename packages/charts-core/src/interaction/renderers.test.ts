// @vitest-environment jsdom
/**
 * The keyboard against the real renderers, in jsdom: what each step says, and
 * which mark it picks out. jsdom has no layout, so where a readout lands, and
 * the crosshair's line, are the browser gates' to check.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart, type ChartSpec } from "../mount.js";
import { Plotband } from "@unovis/ts/components/plotband";
import { Plotline } from "@unovis/ts/components/plotline";
import { composedRenderer, type ComposedChartSpec } from "../renderers/composed.js";
import { candlestickRenderer, type CandlestickChartSpec } from "../renderers/candlestick.js";

beforeAll(() => installChartTestDom(window));
afterEach(() => document.body.replaceChildren());

const DATA = [
  { month: "Jan", revenue: 12, refunds: 3 },
  { month: "Feb", revenue: 15, refunds: 2 },
  { month: "Mar", revenue: 11, refunds: 4 },
];
const SERIES = [
  { key: "revenue", label: "Revenue" },
  { key: "refunds", label: "Refunds" },
];

/** The frame's stage, as an adapter renders it, in a figure with a legend of `keys`. */
function stage(keys: readonly string[] = SERIES.map((s) => s.key)) {
  const figure = document.body.appendChild(document.createElement("figure"));
  const legend = figure.appendChild(document.createElement("ul"));
  for (const key of keys) {
    const button = legend.appendChild(document.createElement("button"));
    button.className = "chart__legend-item";
    button.dataset.series = key;
  }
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
  const hover = (key: string | null) =>
    (key === null ? root : figure.querySelector(`[data-series="${key}"]`)!).dispatchEvent(
      new Event("pointerover", { bubbles: true }),
    );
  return { plot, live, press, hover };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));
const active = (plot: HTMLElement) => plot.querySelectorAll(".chart__mark--active");
/** The series keys whose marks are set back. */
const muted = (plot: HTMLElement) => [
  ...new Set(
    [...plot.querySelectorAll(".chart__mark--muted")].map(
      (el) => el.getAttribute("unovis-series-key") ?? "slice",
    ),
  ),
];
/** The reference lines drawn: Unovis hides a Plotline's group when it has no value. */
const shownLines = (plot: HTMLElement) =>
  [...plot.querySelectorAll<SVGLineElement>(`.${Plotline.selectors.plotline}`)].filter(
    (line) => (line.parentNode as SVGGElement).style.display !== "none",
  );

describe("stepping through a drawn chart", () => {
  it("says every series at each month of a line chart", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    } satisfies ChartSpec);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. Revenue: 12, Refunds: 3");
    press("End");
    expect(live.textContent).toBe("Mar. Revenue: 11, Refunds: 4");
    chart.destroy();
  });

  it("picks out a bar group, reads all its bars, and clears on Escape", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    } satisfies ChartSpec);
    await settle();
    press("ArrowRight");
    press("ArrowRight");
    expect(live.textContent).toBe("Feb. Revenue: 15, Refunds: 2");
    const [group] = active(plot);
    expect(group?.tagName.toLowerCase()).toBe("g");
    expect(group?.querySelectorAll("path")).toHaveLength(2);
    expect(plot.querySelectorAll(".chart-readout__row")).toHaveLength(2);
    press("Escape");
    expect(active(plot)).toHaveLength(0);
    chart.destroy();
  });

  it("keeps the step through a legend toggle, now without the hidden series", async () => {
    const { plot, live, press } = stage();
    const spec: ChartSpec = {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    };
    const chart = mountChart(plot, spec);
    await settle();
    press("End");
    press("Enter");
    chart.update({ ...spec, hidden: ["refunds"] });
    await settle();
    expect(active(plot)).toHaveLength(1);
    expect(plot.querySelectorAll(".chart-readout__row")).toHaveLength(1);
    expect(live.textContent).toBe("Mar. Revenue: 11, Refunds: 4");
    chart.destroy();
  });

  it("steps through a donut's shown slices with their shares", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      kind: "donut",
      data: [
        { channel: "Search", visits: 60 },
        { channel: "Social", visits: 30 },
        { channel: "Email", visits: 10 },
      ],
      index: "channel",
      value: "visits",
      hidden: ["Social"],
      height: 200,
    } satisfies ChartSpec);
    await settle();
    press("End");
    expect(live.textContent).toBe("Email, 14.3%: 10");
    expect(active(plot)).toHaveLength(1);
    press("Home");
    expect(live.textContent).toBe("Search, 85.7%: 60");
    chart.destroy();
  });

  it("has nothing to step through without readouts", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
      tooltip: false,
    } satisfies ChartSpec);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("");
    expect(active(plot)).toHaveLength(0);
    chart.destroy();
  });
});

describe("the legend picks a series out", () => {
  it("sets back every other line while the pointer is on an entry", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    } satisfies ChartSpec);
    await settle();
    hover("revenue");
    expect(muted(plot)).toEqual(["key:refunds"]);
    hover(null);
    expect(muted(plot)).toEqual([]);
    chart.destroy();
  });

  it("sets back the other series' bars in every group, and keeps it through a redraw", async () => {
    const { plot, hover } = stage();
    const spec: ChartSpec = {
      kind: "bar",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
    };
    const chart = mountChart(plot, spec);
    await settle();
    hover("refunds");
    expect(plot.querySelectorAll(".chart__mark--muted")).toHaveLength(DATA.length);
    expect(muted(plot)).toEqual(["key:revenue"]);
    chart.update({ ...spec, data: DATA.map((d) => ({ ...d, revenue: d.revenue + 1 })) });
    await settle();
    expect(muted(plot)).toEqual(["key:revenue"]);
    chart.destroy();
  });

  it("sets back nothing for a hidden series", async () => {
    const { plot, hover } = stage();
    const chart = mountChart(plot, {
      kind: "area",
      data: DATA,
      index: "month",
      series: SERIES,
      hidden: ["refunds"],
      height: 200,
    } satisfies ChartSpec);
    await settle();
    hover("refunds");
    expect(muted(plot)).toEqual([]);
    chart.destroy();
  });

  it("sets back every other slice of a donut", async () => {
    const { plot, hover } = stage(["Search", "Social", "Email"]);
    const chart = mountChart(plot, {
      kind: "donut",
      data: [
        { channel: "Search", visits: 60 },
        { channel: "Social", visits: 30 },
        { channel: "Email", visits: 10 },
      ],
      index: "channel",
      value: "visits",
      height: 200,
    } satisfies ChartSpec);
    await settle();
    hover("Social");
    expect(plot.querySelectorAll(".chart__mark--muted")).toHaveLength(2);
    chart.destroy();
  });
});

describe("references and the zero line", () => {
  it("draws a zero line where the value axis crosses zero, and takes it away when it stops", async () => {
    const { plot } = stage();
    const spec: ChartSpec = {
      kind: "bar",
      data: [
        { month: "Jan", revenue: 12, refunds: -3 },
        { month: "Feb", revenue: 15, refunds: -2 },
      ],
      index: "month",
      series: SERIES,
      height: 200,
    };
    const chart = mountChart(plot, spec);
    await settle();
    const [zero] = shownLines(plot);
    expect(zero).toBeDefined();
    // Horizontal, at the value axis' zero: the plot runs from -5 to 15 here.
    expect(zero!.getAttribute("y1")).toBe(zero!.getAttribute("y2"));
    chart.update({ ...spec, data: DATA });
    await settle();
    expect(shownLines(plot)).toHaveLength(0);
    chart.destroy();
  });

  it("draws each reference with its label, and stretches the axis to a target past the marks", async () => {
    const { plot } = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
      references: [
        { label: "Target", value: 40 },
        { label: "Normal", from: 5, to: 10 },
        { label: "Launch", axis: "index", value: "Feb" },
      ],
    } satisfies ChartSpec);
    await settle();
    expect(shownLines(plot)).toHaveLength(2);
    expect(plot.querySelectorAll(`.${Plotband.selectors.plotband}`)).toHaveLength(1);
    const labels = [...plot.querySelectorAll("text")].map((t) => t.textContent);
    expect(labels).toEqual(expect.arrayContaining(["Target", "Normal", "Launch", "40"]));
    chart.destroy();
  });

  it("still reads every series in the readout, and nothing from the references", async () => {
    const { plot, live, press } = stage();
    const chart = mountChart(plot, {
      kind: "line",
      data: DATA,
      index: "month",
      series: SERIES,
      height: 200,
      references: [{ label: "Target", value: 40 }],
    } satisfies ChartSpec);
    await settle();
    press("ArrowRight");
    expect(live.textContent).toBe("Jan. Revenue: 12, Refunds: 3");
    chart.destroy();
  });
});

describe("linked cursors", () => {
  it("shows a keyboard step's month on every chart in the group, by value", async () => {
    const line = stage();
    const bars = stage();
    const other = stage();
    const composed = stage();
    const candles = stage();
    const base = { index: "month", series: SERIES, height: 200, syncId: "months" };
    const charts = [
      mountChart(line.plot, { kind: "line", data: DATA, ...base } satisfies ChartSpec),
      // The bars start a month later: Feb is their first step, not their second.
      mountChart(bars.plot, { kind: "bar", data: DATA.slice(1), ...base } satisfies ChartSpec),
      mountChart(other.plot, { kind: "bar", data: DATA, ...base, syncId: "other" }),
      mountChart(
        composed.plot,
        {
          kind: "composed",
          data: DATA,
          index: "month",
          series: [{ key: "revenue", label: "Revenue", type: "bar" }],
          height: 200,
          syncId: "months",
        } satisfies ComposedChartSpec,
        composedRenderer,
      ),
      mountChart(
        candles.plot,
        {
          kind: "candlestick",
          data: [
            { month: "Feb", open: 1, high: 4, low: 0, close: 3 },
            { month: "Mar", open: 3, high: 5, low: 2, close: 2 },
          ],
          index: "month",
          height: 200,
          syncId: "months",
        } satisfies CandlestickChartSpec,
        candlestickRenderer,
      ),
    ];
    await settle();
    line.press("ArrowRight");
    line.press("ArrowRight");
    expect(line.live.textContent).toBe("Feb. Revenue: 15, Refunds: 2");
    // The bars mark Feb's group and read it out; only the driver speaks.
    const [group] = active(bars.plot);
    expect(group?.querySelectorAll("path")).toHaveLength(2);
    expect(bars.plot.querySelector(".chart-readout")?.textContent).toContain("Feb");
    expect(bars.live.textContent).toBe("");
    expect(active(candles.plot)).toHaveLength(1);
    // Another group, and a chart driven by another's crosshair, are left alone.
    expect(active(other.plot)).toHaveLength(0);
    line.press("ArrowLeft");
    // Jan: the bars and the candles have none, so they show nothing.
    expect(active(bars.plot)).toHaveLength(0);
    expect(active(candles.plot)).toHaveLength(0);
    line.press("Escape");
    // A composed chart drives the group too.
    composed.press("End");
    expect(active(candles.plot)).toHaveLength(1);
    expect(bars.plot.querySelector(".chart-readout")?.textContent).toContain("Mar");
    composed.press("Escape");
    expect(active(candles.plot)).toHaveLength(0);
    charts.forEach((chart) => chart.destroy());
  });
});
