import { describe, expect, it } from "vitest";
import { dayLabel, monthLabel, monthName, weekdayLabels } from "./dateUtils.js";

/** Saturday 14 March 2026. */
const MARCH_14 = { year: 2026, month: 2, day: 14 };

describe("weekdayLabels", () => {
  it("keeps the two-letter English headings", () => {
    expect(weekdayLabels(0, "en-US")).toEqual(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]);
    expect(weekdayLabels(1, "en-US")).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
  });

  it("keeps the two-letter German headings", () => {
    expect(weekdayLabels(0, "de-DE")).toEqual(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"]);
  });

  it.each(["ar", "ar-EG", "he-IL", "vi-VN", "pt-BR"])(
    "gives seven different headings in %s",
    (locale) => {
      expect(new Set(weekdayLabels(0, locale)).size).toBe(7);
    },
  );

  it("uses the narrow names in Arabic, where every short name starts with ال", () => {
    expect(weekdayLabels(0, "ar")).toEqual(["ح", "ن", "ث", "ر", "خ", "ج", "س"]);
  });

  it("uses the whole short names when the narrow ones collide too", () => {
    // Portuguese: "do se te qu qu se sá" and "D S T Q Q S S" both repeat.
    expect(weekdayLabels(0, "pt-BR")).toEqual([
      "dom.",
      "seg.",
      "ter.",
      "qua.",
      "qui.",
      "sex.",
      "sáb.",
    ]);
  });
});

describe("month labels", () => {
  it("name Gregorian months in Persian", () => {
    expect(monthName(2026, 2, "fa-IR")).toBe("مارس");
    expect(monthLabel(2026, 2, "fa-IR")).toBe("مارس ۲۰۲۶");
  });

  it("use the Gregorian year in Thai", () => {
    expect(monthLabel(2026, 2, "th-TH")).toBe("มีนาคม 2026");
  });

  it("use Gregorian months in Saudi Arabic", () => {
    expect(monthName(2026, 2, "ar-SA")).toBe("مارس");
  });

  it("stay Gregorian when the locale asks for another calendar", () => {
    expect(monthName(2026, 2, "fa-IR-u-ca-persian")).toBe("مارس");
  });

  it("are unchanged in English", () => {
    expect(monthName(2026, 2, "en-US")).toBe("March");
    expect(monthLabel(2026, 2, "en-US")).toBe("March 2026");
  });
});

describe("dayLabel", () => {
  it("names a day in full", () => {
    expect(dayLabel(MARCH_14, "en-US")).toBe("Saturday, March 14, 2026");
    expect(dayLabel(MARCH_14, "de-DE")).toBe("Samstag, 14. März 2026");
  });

  it("names the Gregorian day in Persian", () => {
    expect(dayLabel(MARCH_14, "fa-IR")).toBe("شنبه ۱۴ مارس ۲۰۲۶");
  });

  it("names the Gregorian day in Thai", () => {
    expect(dayLabel(MARCH_14, "th-TH")).toBe("วันเสาร์ที่ 14 มีนาคม 2026");
  });
});
