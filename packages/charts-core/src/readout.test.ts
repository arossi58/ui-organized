// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readoutElement, readoutText } from "./readout.js";

describe("readoutElement", () => {
  it("writes every label as text, so a series name is never markup", () => {
    const hostile = '<img src=x onerror="window.pwned=1">';
    const el = readoutElement(document, hostile, [
      { label: hostile, value: "1,200", colorVar: "var(--color-chart-1)", shape: "line" },
    ]);
    expect(el.querySelector("img")).toBeNull();
    expect(el.querySelector(".chart-readout__title")!.textContent).toBe(hostile);
    expect(el.querySelector(".chart-readout__label")!.textContent).toBe(hostile);
  });

  it("leads with the value and keys the row with the mark's shape", () => {
    const el = readoutElement(document, null, [
      { label: "Revenue", value: "1,200", colorVar: "var(--color-chart-2)", shape: "rect" },
    ]);
    const row = el.querySelector(".chart-readout__row")!;
    expect([...row.children].map((c) => c.className)).toEqual([
      "chart-readout__key chart-readout__key--rect",
      "chart-readout__value",
      "chart-readout__label",
    ]);
    expect((row.children[0] as HTMLElement).style.getPropertyValue("--chart-key-color")).toBe(
      "var(--color-chart-2)",
    );
    expect(el.querySelector(".chart-readout__title")).toBeNull();
  });
});

describe("readoutText", () => {
  const rows = [
    { label: "Revenue", value: "$1,200", colorVar: "", shape: "line" as const },
    { label: "Costs", value: "$800", colorVar: "", shape: "line" as const },
  ];

  it("says the title, then each value with its name", () => {
    expect(readoutText("Mar", rows)).toBe("Mar. Revenue: $1,200, Costs: $800");
  });

  it("says the values alone when there is no title", () => {
    expect(readoutText(null, rows.slice(0, 1))).toBe("Revenue: $1,200");
  });
});
