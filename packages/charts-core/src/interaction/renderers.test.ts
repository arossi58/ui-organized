// @vitest-environment jsdom
/**
 * The keyboard against the real renderers, in jsdom: what each step says, and
 * which mark it picks out. jsdom has no layout, so where a readout lands, and
 * the crosshair's line, are the browser gates' to check.
 */
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { installChartTestDom } from "../testing.js";
import { mountChart, type ChartSpec } from "../mount.js";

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

/** The frame's stage, as an adapter renders it. */
function stage() {
  const root = document.body.appendChild(document.createElement("div"));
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
const active = (plot: HTMLElement) => plot.querySelectorAll(".chart__mark--active");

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
