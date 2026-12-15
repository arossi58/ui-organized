import { describe, expect, it } from "vitest";
import { chartRootClass } from "./frame.js";
import type { ChartTextSize } from "./types.js";

describe("chartRootClass", () => {
  it("names the kind, and a text size only when it is not the default", () => {
    expect(chartRootClass("bar")).toBe("chart chart--bar");
    expect(chartRootClass("bar", "md")).toBe("chart chart--bar");
    expect(chartRootClass("bar", "sm")).toBe("chart chart--bar chart--text-sm");
    expect(chartRootClass("sankey", "lg")).toBe("chart chart--sankey chart--text-lg");
  });

  it("adds the brand palette's modifier, and nothing for the categorical default", () => {
    expect(chartRootClass("bar", undefined, "brand")).toBe("chart chart--bar chart--palette-brand");
    expect(chartRootClass("donut", "lg", "brand")).toBe(
      "chart chart--donut chart--text-lg chart--palette-brand",
    );
    expect(chartRootClass("bar", "md", "categorical")).toBe("chart chart--bar");
  });

  it("treats a text size it does not know as the default", () => {
    expect(chartRootClass("line", "xl" as ChartTextSize)).toBe("chart chart--line");
  });
});
