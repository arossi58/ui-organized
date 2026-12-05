import { describe, expect, it } from "vitest";
import {
  arrowStep,
  isMirroredGlyph,
  logicalKey,
  localeDirection,
  localeForDirection,
  MIRRORED_GLYPHS,
} from "./direction.js";
import { SYSTEM_GLYPHS } from "./icons/systemGlyphs.js";

describe("arrowStep", () => {
  it("reads Right as forward in a left-to-right page and back in a right-to-left one", () => {
    expect(arrowStep("ArrowRight", "ltr")).toBe(1);
    expect(arrowStep("ArrowLeft", "ltr")).toBe(-1);
    expect(arrowStep("ArrowRight", "rtl")).toBe(-1);
    expect(arrowStep("ArrowLeft", "rtl")).toBe(1);
  });

  it("never swaps Up and Down", () => {
    for (const dir of ["ltr", "rtl"] as const) {
      expect(arrowStep("ArrowDown", dir, "vertical")).toBe(1);
      expect(arrowStep("ArrowUp", dir, "vertical")).toBe(-1);
    }
  });

  it("answers only to the arrows of its orientation", () => {
    expect(arrowStep("ArrowDown", "ltr", "horizontal")).toBe(0);
    expect(arrowStep("ArrowRight", "ltr", "vertical")).toBe(0);
    expect(arrowStep("ArrowDown", "rtl", "both")).toBe(1);
    expect(arrowStep("ArrowLeft", "rtl", "both")).toBe(1);
    expect(arrowStep("Enter", "ltr", "both")).toBe(0);
  });

  it("defaults to a horizontal, left-to-right list", () => {
    expect(arrowStep("ArrowRight")).toBe(1);
    expect(arrowStep("ArrowDown")).toBe(0);
  });
});

describe("mirrored glyphs", () => {
  it("are all system glyphs", () => {
    for (const glyph of MIRRORED_GLYPHS) expect(SYSTEM_GLYPHS).toContain(glyph);
  });

  it("flip the glyphs that point along the line, not rotations or media", () => {
    expect(isMirroredGlyph("chevron-right")).toBe(true);
    expect(isMirroredGlyph("chevron-left")).toBe(true);
    expect(isMirroredGlyph("refresh")).toBe(false);
    expect(isMirroredGlyph("play")).toBe(false);
    expect(isMirroredGlyph("chevron-down")).toBe(false);
    expect(isMirroredGlyph(undefined)).toBe(false);
  });
});

describe("localeForDirection", () => {
  it("reads a locale's direction from its script", () => {
    expect(localeDirection("en-US")).toBe("ltr");
    expect(localeDirection("ar")).toBe("rtl");
    expect(localeDirection("he-IL")).toBe("rtl");
    expect(localeDirection("ar-Latn")).toBe("ltr");
  });

  it("returns a locale already in the direction unchanged", () => {
    expect(localeForDirection("en-US", "ltr")).toBe("en-US");
    expect(localeForDirection("ar-EG", "rtl")).toBe("ar-EG");
  });

  it("swaps only the script, so the language and region survive", () => {
    expect(localeForDirection("en-US", "rtl")).toBe("en-Arab-US");
    expect(localeForDirection("he-IL", "ltr")).toBe("he-Latn-IL");
    for (const [locale, dir] of [
      ["en-US", "rtl"],
      ["de-DE", "rtl"],
      ["ar", "ltr"],
      ["he-IL", "ltr"],
    ] as const) {
      const swapped = localeForDirection(locale, dir);
      expect(localeDirection(swapped)).toBe(dir);
      const date = new Date(2026, 11, 4, 15, 30);
      const format = (l: string) =>
        new Intl.DateTimeFormat(l, { dateStyle: "full", timeStyle: "short" }).format(date);
      expect(format(swapped)).toBe(format(locale));
    }
  });
});

describe("logicalKey", () => {
  it("swaps Left and Right under rtl and leaves every other key alone", () => {
    expect(logicalKey("ArrowLeft", "rtl")).toBe("ArrowRight");
    expect(logicalKey("ArrowRight", "rtl")).toBe("ArrowLeft");
    for (const key of ["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "Enter", "a"]) {
      expect(logicalKey(key, "rtl")).toBe(key);
    }
  });

  it("is the identity in a left-to-right page", () => {
    expect(logicalKey("ArrowLeft")).toBe("ArrowLeft");
    expect(logicalKey("ArrowRight", "ltr")).toBe("ArrowRight");
  });
});
