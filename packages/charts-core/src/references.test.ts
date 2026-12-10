import { describe, expect, it } from "vitest";
import { placeReferences, referenceFootnotes, referenceValues } from "./references.js";

const MONTHS = [{ month: "Jan" }, { month: "Feb" }, { month: "Mar" }];

describe("placeReferences", () => {
  it("places value-axis lines and bands at their values, a band's ends in order", () => {
    expect(
      placeReferences(
        [
          { label: "Target", value: 150 },
          { label: "Normal", from: 120, to: 80 },
        ],
        MONTHS,
        "month",
        "category",
      ),
    ).toEqual([
      { key: "0", label: "Target", axis: "value", kind: "line", at: 150 },
      { key: "1", label: "Normal", axis: "value", kind: "band", from: 80, to: 120 },
    ]);
  });

  it("places an index line at its category's position, and a date at its time", () => {
    const [launch] = placeReferences(
      [{ label: "Launch", axis: "index", value: "Feb" }],
      MONTHS,
      "month",
      "category",
    );
    expect(launch).toMatchObject({ kind: "line", at: 1 });
    const days = [{ day: new Date(2026, 0, 1) }, { day: new Date(2026, 0, 2) }];
    const [cutover] = placeReferences(
      [{ label: "Cutover", axis: "index", value: new Date(2026, 0, 2) }],
      days,
      "day",
      "date",
    );
    expect(cutover).toMatchObject({ at: new Date(2026, 0, 2).getTime() });
  });

  it("leaves off the plot what its axis has no place for", () => {
    expect(
      placeReferences(
        [
          { label: "Typo", axis: "index", value: "Fbe" },
          { label: "Words", value: "high" },
          { label: "Date on values", value: new Date(0) },
        ],
        MONTHS,
        "month",
        "category",
      ),
    ).toEqual([]);
  });

  it("gives the value axis only the value-axis references to reach", () => {
    const placed = placeReferences(
      [
        { label: "Target", value: 150 },
        { label: "Q1", axis: "index", from: "Jan", to: "Mar" },
        { label: "Normal", from: 80, to: 120 },
      ],
      MONTHS,
      "month",
      "category",
    );
    expect(referenceValues(placed)).toEqual([150, 80, 120]);
  });
});

describe("referenceFootnotes", () => {
  it("writes each reference as its axis writes values, a band as a range", () => {
    expect(
      referenceFootnotes(
        [
          { label: "Target", value: 1500 },
          { label: "Normal", from: 800, to: 1200 },
          { label: "Launch", axis: "index", value: "Feb" },
        ],
        { type: "category", valueFormat: { style: "currency", currency: "USD" }, locale: "en-US" },
      ),
    ).toEqual([
      { key: "0", header: "Target", text: "$1,500.00" },
      { key: "1", header: "Normal", text: "$800.00–$1,200.00" },
      { key: "2", header: "Launch", text: "Feb" },
    ]);
  });

  it("writes a date reference in the index's format, from a date or its text", () => {
    const [cutover] = referenceFootnotes(
      [{ label: "Cutover", axis: "index", value: "2026-03-02T12:00:00" }],
      { type: "date", indexFormat: { month: "short", day: "numeric" }, locale: "en-US" },
    );
    expect(cutover?.text).toBe("Mar 2");
  });

  it("lists nothing without references", () => {
    expect(referenceFootnotes(undefined, { type: "category" })).toEqual([]);
  });
});
