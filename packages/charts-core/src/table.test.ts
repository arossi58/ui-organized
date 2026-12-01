import { describe, expect, it } from "vitest";
import { donutCategories, resolveSeries } from "./series.js";
import { chartTable, donutTable } from "./table.js";

describe("chartTable", () => {
  const data = [
    { month: "Jan", revenue: 1200, refunds: 80 },
    { month: "Feb", revenue: 1480.5, refunds: null },
  ];
  const series = resolveSeries(
    [
      { key: "revenue", label: "Revenue", format: { style: "currency", currency: "USD" } },
      { key: "refunds", label: "Refunds" },
    ],
    [],
  );

  it("is one row per datum and one column per visible series, formatted", () => {
    const table = chartTable(data, "month", series, { indexLabel: "Month", locale: "en-US" });
    expect(table.indexLabel).toBe("Month");
    expect(table.columns.map((c) => c.label)).toEqual(["Revenue", "Refunds"]);
    expect(table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Jan", "$1,200.00", "80"],
      ["Feb", "$1,480.50", "–"],
    ]);
  });

  it("leaves a hidden series out, as the plot does", () => {
    const hidden = resolveSeries(
      [
        { key: "revenue", label: "Revenue" },
        { key: "refunds", label: "Refunds" },
      ],
      ["refunds"],
    );
    expect(
      chartTable(data, "month", hidden, { indexLabel: "Month" }).columns.map((c) => c.key),
    ).toEqual(["revenue"]);
  });
});

describe("donutTable", () => {
  it("gives each visible slice its value and share of the visible total", () => {
    const cats = donutCategories(
      [
        { name: "Direct", v: 30 },
        { name: "Search", v: 10 },
        { name: "Social", v: 60 },
      ],
      "name",
      "v",
      ["Social"],
    );
    const table = donutTable(cats, {
      indexLabel: "Channel",
      valueLabel: "Visits",
      locale: "en-US",
    });
    expect(table.rows.map((r) => [r.header, ...r.cells])).toEqual([
      ["Direct", "30", "75%"],
      ["Search", "10", "25%"],
    ]);
  });
});
