import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { toISODate, type YMD } from "./dateUtils.js";
import {
  firstDayOfWeek,
  formatTypedDate,
  isWeekendDay,
  pastedDateText,
  readTypedDate,
  typedDatePlaceholder,
} from "./typedDate.js";

/** What a date field reads, as ISO, or null. */
const read = (text: string, locale: string, currentYear?: number) => {
  const day = readTypedDate(text, locale, currentYear);
  return day ? toISODate(day) : null;
};
const APRIL_3: YMD = { year: 2026, month: 3, day: 3 };

describe("readTypedDate", () => {
  // #392's table: the field shows these, so typing them back must save that day.
  it.each([
    ["en-US", "04/03/2026"],
    ["en-US", "4/3/2026"],
    ["en-GB", "03/04/2026"],
    ["fr-FR", "03/04/2026"],
    ["de-DE", "03.04.2026"],
    ["de-DE", "3.4.2026"],
    ["nl-NL", "03-04-2026"],
    ["ja-JP", "2026/04/03"],
    ["ko-KR", "2026. 04. 03."],
    ["bg-BG", "03.04.2026 г."],
  ])("reads %s %j in the locale's order", (locale, text) => {
    expect(read(text, locale)).toBe("2026-04-03");
  });

  it("reads a day past the 12th that the month-first reading cleared (#392)", () => {
    expect(read("21/05/2026", "en-GB")).toBe("2026-05-21");
  });

  // #398: Arabic and Persian, typed exactly as the field shows them.
  it.each([
    ["ar-EG", "٠٣\u200f/٠٤\u200f/٢٠٢٦"],
    ["ar-EG", "٠٣/٠٤/٢٠٢٦"],
    ["ar-EG", "\u061c٠٣/\u061c٠٤/\u061c٢٠٢٦"],
    ["ar-EG", "03/04/2026"],
    ["fa-IR", "۲۰۲۶/۰۴/۰۳"],
    ["fa-IR", "\u200e۲۰۲۶/۰۴/۰۳\u200e"],
    ["fa-IR", "2026/04/03"],
  ])("reads %s %j in its own digits, or in Latin ones", (locale, text) => {
    expect(read(text, locale)).toBe("2026-04-03");
  });

  it("reads Persian digits as a Gregorian date, the calendar the grid uses", () => {
    // What the field showed before: the Solar Hijri date. It is now a Gregorian
    // year like any other four digits.
    expect(read("۱۴۰۵/۰۱/۱۴", "fa-IR")).toBe("1405-01-14");
  });

  it.each(["en-US", "en-GB", "fr-FR", "de-DE", "ar-EG", "fa-IR", "nl-NL", "ja-JP"])(
    "reads an ISO date in %s, whatever its own order",
    (locale) => {
      expect(read("2026-04-03", locale)).toBe("2026-04-03");
      expect(read(" 2026-4-3 ", locale)).toBe("2026-04-03");
    },
  );

  it("reads ISO in the locale's digits too", () => {
    expect(read("۲۰۲۶-۰۴-۰۳", "fa-IR")).toBe("2026-04-03");
    expect(read("٢٠٢٦-٠٤-٠٣", "ar-EG")).toBe("2026-04-03");
  });

  // #398: en-US saved 9999-01-01 for these.
  it.each([
    ["en-US", "April 3, 2026"],
    ["en-US", "Apr 3, 2026"],
    ["en-US", "april 3 2026"],
    ["en-US", "3 April 2026"],
    ["en-GB", "3 April 2026"],
    ["en-GB", "3 Apr 2026"],
    ["fr-FR", "3 avril 2026"],
    ["fr-FR", "3 avr. 2026"],
    ["de-DE", "3. April 2026"],
    ["de-DE", "3. Apr. 2026"],
    ["es-ES", "3 de abril de 2026"],
    ["ru-RU", "3 апреля 2026 г."],
    ["he-IL", "3 באפריל 2026"],
    ["ar-EG", "٣ أبريل ٢٠٢٦"],
    ["fa-IR", "۳ آوریل ۲۰۲۶"],
    ["ko-KR", "2026년 4월 3일"],
    ["ja-JP", "2026年4月3日"],
    // Its field shows 03/04/2026, day first, but this is year first.
    ["zh-HK", "2026年4月3日"],
    ["ca-ES", "3 d’abril del 2026"],
  ])("reads %s %j with the month written out", (locale, text) => {
    expect(read(text, locale)).toBe("2026-04-03");
  });

  it("reads a month whose name is two words", () => {
    expect(read("3 Meán Fómhair 2026", "ga-IE")).toBe("2026-09-03");
    expect(read("3 de maig del 2026", "ca-ES")).toBe("2026-05-03");
  });

  it("reads the field's own order before ISO where the two clash", () => {
    // ky-KG shows 3 April as 2026-03-04, year, day, month.
    expect(formatTypedDate(APRIL_3, "ky-KG")).toBe("2026-03-04");
    expect(read("2026-03-04", "ky-KG")).toBe("2026-04-03");
  });

  it("takes the day and the year from the locale when both are two digits", () => {
    expect(read("April 3, 26", "en-US", 2027)).toBe("2026-04-03");
    expect(read("3 April 26", "en-GB", 2027)).toBe("2026-04-03");
  });

  it.each([
    ["31/02/2026", "en-GB"],
    ["02/31/2026", "en-US"],
    ["2026-02-30", "en-US"],
    ["2026-02-29", "en-US"],
    ["2026-13-01", "en-US"],
    ["13/13/2026", "en-GB"],
    ["00/10/2026", "en-GB"],
  ])("rejects the impossible day %j (%s)", (text, locale) => {
    expect(read(text, locale)).toBeNull();
  });

  it("reads 29 February in a leap year", () => {
    expect(read("2024-02-29", "en-US")).toBe("2024-02-29");
    expect(read("29/02/2024", "en-GB")).toBe("2024-02-29");
  });

  it.each([
    "",
    "   ",
    "hello",
    "04/03",
    "April 2026",
    "04/03/202",
    "04/03/20266",
    "004/03/2026",
    "04/03/2026/01",
    "0999-01-01",
    "Smarch 3, 2026",
    "April 3, 2026 May",
    "April May 3, 2026",
    "04#03#2026",
    "2026-04-03T10:00",
    "१२/०३/२०२६",
  ])("rejects %j, which it cannot read", (text) => {
    expect(read(text, "en-US")).toBeNull();
  });

  // zag's normalizeYear, which is what React, Vue and Svelte did so far: the
  // current century, unless that is more than ten years ahead.
  it.each([
    ["04/03/26", 2027, "2026-04-03"],
    ["04/03/37", 2027, "2037-04-03"],
    ["04/03/38", 2027, "1938-04-03"],
    ["04/03/99", 2027, "1999-04-03"],
    ["04/03/00", 2027, "2000-04-03"],
    ["04/03/27", 2027, "2027-04-03"],
  ])("reads the two-digit year in %j in %i as %s", (text, currentYear, expected) => {
    expect(read(text, "en-US", currentYear)).toBe(expected);
  });

  it("reads back what it formats, in every locale", () => {
    const days: YMD[] = [
      APRIL_3,
      { year: 2026, month: 11, day: 31 },
      { year: 2024, month: 1, day: 29 },
      { year: 1999, month: 0, day: 1 },
    ];
    for (const locale of [
      "en-US",
      "en-GB",
      "fr-FR",
      "de-DE",
      "ar-EG",
      "fa-IR",
      "th-TH",
      "ja-JP",
      "ko-KR",
      "bg-BG",
      "hu-HU",
      "ps-AF",
      "bn-BD",
      "ne-NP",
      "ky-KG",
      "zh-HK",
    ]) {
      for (const day of days) {
        expect(readTypedDate(formatTypedDate(day, locale), locale), locale).toEqual(day);
      }
    }
  });
});

describe("readTypedDate west of UTC", () => {
  // #392's last row: `new Date("2026-04-03")` is midnight UTC, which is the
  // evening of 2 April in Los Angeles. Nothing here builds a Date from text.
  const zone = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = "America/Los_Angeles";
  });
  afterAll(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it("reads an ISO date as that local day", () => {
    expect(new Date(2026, 3, 3).getTimezoneOffset()).toBeGreaterThan(0);
    expect(readTypedDate("2026-04-03", "en-US")).toEqual(APRIL_3);
    expect(formatTypedDate(APRIL_3, "en-US")).toBe("04/03/2026");
  });
});

describe("formatTypedDate", () => {
  it.each([
    ["en-US", "04/03/2026"],
    ["en-GB", "03/04/2026"],
    ["de-DE", "03.04.2026"],
    ["ar-EG", "٠٣\u200f/٠٤\u200f/٢٠٢٦"],
    // Gregorian in Persian digits, not the Solar Hijri ۱۴۰۵/۰۱/۱۴ (#398).
    ["fa-IR", "۲۰۲۶/۰۴/۰۳"],
    // And 2026, not the Buddhist 2569.
    ["th-TH", "03/04/2026"],
  ])("shows 3 April 2026 in %s as %j", (locale, shown) => {
    expect(formatTypedDate(APRIL_3, locale)).toBe(shown);
  });
});

describe("typedDatePlaceholder", () => {
  it.each([
    ["en-US", "mm/dd/yyyy"],
    ["en-GB", "dd/mm/yyyy"],
    ["de-DE", "dd.mm.yyyy"],
    ["ar-EG", "dd\u200f/mm\u200f/yyyy"],
    ["fa-IR", "yyyy/mm/dd"],
  ])("spells %s's order as %j", (locale, placeholder) => {
    expect(typedDatePlaceholder(locale)).toBe(placeholder);
  });
});

describe("pastedDateText", () => {
  const paste = { inputType: "insertFromPaste", data: null };

  it("puts a pasted date the field can read in the field's own format", () => {
    expect(pastedDateText("2026-04-03", paste, "en-US")).toBe("04/03/2026");
    expect(
      pastedDateText("April 3, 2026", { inputType: "insertText", data: "April 3, 2026" }, "en-US"),
    ).toBe("04/03/2026");
    expect(pastedDateText("2026-04-03", {}, "de-DE")).toBe("03.04.2026");
  });

  it("leaves typing, deleting, composing and what it cannot read alone", () => {
    expect(pastedDateText("04/03/26", { inputType: "insertText", data: "6" }, "en-US")).toBeNull();
    expect(
      pastedDateText("04/03/20", { inputType: "deleteContentBackward", data: null }, "en-US"),
    ).toBeNull();
    expect(pastedDateText("2026-04-03", { ...paste, isComposing: true }, "en-US")).toBeNull();
    expect(pastedDateText("not a date", paste, "en-US")).toBeNull();
    expect(pastedDateText("04/03/2026", paste, "en-US")).toBeNull();
  });
});

describe("firstDayOfWeek", () => {
  const WEEK_STARTS = [
    ["en-US", 0],
    ["en-GB", 1],
    ["de-DE", 1],
    ["fr-FR", 1],
    ["ar-EG", 6],
    ["fa-IR", 6],
    ["he-IL", 0],
    ["ja-JP", 0],
    ["en-US-u-fw-mon", 1],
    ["en-US-u-ca-iso8601", 1],
  ] as const;

  it.each(WEEK_STARTS)("starts %s's week on day %i", (locale, day) => {
    expect(firstDayOfWeek(locale)).toBe(day);
  });

  describe("without Intl.Locale#getWeekInfo (Firefox)", () => {
    const proto = Intl.Locale.prototype as { getWeekInfo?: unknown };
    const own = Object.getOwnPropertyDescriptor(proto, "getWeekInfo");
    beforeAll(() => {
      delete proto.getWeekInfo;
    });
    afterEach(() => {
      expect("getWeekInfo" in new Intl.Locale("en-US")).toBe(false);
    });
    afterAll(() => {
      if (own) Object.defineProperty(proto, "getWeekInfo", own);
    });

    it.each(WEEK_STARTS)("still starts %s's week on day %i", (locale, day) => {
      expect(firstDayOfWeek(locale)).toBe(day);
    });

    it("reads the Maldives' Friday and a -fw- key", () => {
      expect(firstDayOfWeek("dv-MV")).toBe(5);
      expect(firstDayOfWeek("de-DE-u-fw-sun")).toBe(0);
      expect(firstDayOfWeek("en-US-u-ca-gregory-fw-sat")).toBe(6);
    });
  });
});

describe("isWeekendDay", () => {
  // 2026-04-03 is a Friday, the 4th a Saturday and the 5th a Sunday.
  const weekend = (locale: string) =>
    [3, 4, 5].map((day) => isWeekendDay({ year: 2026, month: 3, day }, locale));

  it("is Saturday and Sunday by default, Friday and Saturday in Egypt, Friday in Iran", () => {
    expect(weekend("en-US")).toEqual([false, true, true]);
    expect(weekend("de-DE")).toEqual([false, true, true]);
    expect(weekend("ar-EG")).toEqual([true, true, false]);
    expect(weekend("fa-IR")).toEqual([true, false, false]);
  });
});
