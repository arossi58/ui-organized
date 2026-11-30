import { describe, expect, it } from "vitest";
import { describeTrend } from "./a11y.js";

const rows = (values: number[]) => values.map((v) => ({ v }));

describe("describeTrend", () => {
  it("says which way it went, from where to where, over how many points", () => {
    expect(describeTrend("Revenue", rows([1200, 1300, 1480]), "v", { locale: "en-US" })).toBe(
      "Revenue, rising from 1,200 to 1,480 over 3 points",
    );
    expect(describeTrend("Churn", rows([9, 7, 4]), "v")).toBe(
      "Churn, falling from 9 to 4 over 3 points",
    );
  });

  it("calls a line that ends where it started flat", () => {
    expect(describeTrend("Load", rows([5, 9, 5]), "v")).toBe("Load, flat at 5 over 3 points");
  });

  it("handles no data and one point", () => {
    expect(describeTrend("Load", [], "v")).toBe("Load, no data");
    expect(describeTrend("Load", rows([5]), "v")).toBe("Load, 5");
  });
});
