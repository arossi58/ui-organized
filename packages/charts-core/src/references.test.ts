import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { xyChartModel } from "./models/xy.js";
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

// A day on its own is that day's local midnight, as `toTime` reads it, not
// UTC's, which is the day before west of Greenwich (#394). CI runs in UTC,
// where both read the same, so this pins a zone west of it.
describe("a date reference given as a day, west of UTC", () => {
  const zone = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = "America/Los_Angeles";
  });
  afterAll(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  // Made in each test, once the zone is set: a Date made before it would be
  // another zone's midnight.
  const days = () => [9, 10, 11].map((d) => ({ day: new Date(2026, 2, d), visits: d }));
  const references = () => [
    { label: "Text", axis: "index" as const, value: "2026-03-10" },
    { label: "Date", axis: "index" as const, value: new Date(2026, 2, 10) },
  ];

  it("runs in the zone it asks for", () => {
    expect(new Date(2026, 2, 10).getTimezoneOffset()).toBe(7 * 60);
  });

  it("places the day itself, where a Date for that day goes", () => {
    const [text, date] = placeReferences(references(), days(), "day", "date");
    expect(text).toMatchObject({ at: new Date(2026, 2, 10).getTime() });
    expect(date).toMatchObject({ at: new Date(2026, 2, 10).getTime() });
  });

  it("lists the day itself in the table", () => {
    const model = xyChartModel(
      {
        kind: "line",
        data: days(),
        index: "day",
        series: [{ key: "visits", label: "Visits" }],
        references: references(),
        locale: "en-US",
        height: 240,
      },
      [],
    );
    expect(model.table.footnotes?.map((f) => f.text)).toEqual(["Mar 10, 2026", "Mar 10, 2026"]);
  });

  it("writes text it can't read as a date as it is given", () => {
    const [note] = referenceFootnotes([{ label: "Soon", axis: "index", value: "soon" }], {
      type: "date",
      locale: "en-US",
    });
    expect(note?.text).toBe("soon");
  });
});
