import { describe, expect, it } from "vitest";
import { apcaContrast, contrastRatio, textContrast, TEXT_CONTRAST_MIN } from "./contrast.js";

describe("apcaContrast", () => {
  // Reference values from the apca-w3 0.0.98G-4g README. Both polarities, so a
  // swapped exponent pair or a WCAG-style piecewise curve shows up here.
  it.each([
    ["#888888", "#ffffff", 63.056469930209424],
    ["#ffffff", "#888888", -68.54146436644962],
    ["#000000", "#aaaaaa", 58.146262578561334],
    ["#aaaaaa", "#000000", -56.24113336839742],
    ["#112233", "#ddeeff", 91.66830811481631],
    ["#ddeeff", "#112233", -93.06770049484275],
    ["#112233", "#444444", 8.32326136957393],
    ["#444444", "#112233", -7.526878460278154],
  ])("%s on %s reads Lc %d", (text, background, lc) => {
    expect(apcaContrast(text, background)).toBeCloseTo(lc, 6);
  });

  it("reads 0 for the same color", () => {
    expect(apcaContrast("#777777", "#777777")).toBe(0);
  });
});

describe("textContrast", () => {
  it("is the WCAG ratio under wcag, whichever color is the text", () => {
    expect(textContrast("#ffffff", "#2563eb", "wcag")).toBe(contrastRatio("#2563eb", "#ffffff"));
  });

  it("is |Lc| under apca, so a reverse-polarity pass scores positive", () => {
    expect(textContrast("#ffffff", "#000000", "apca")).toBeGreaterThan(TEXT_CONTRAST_MIN.apca);
  });

  // The case APCA exists for: WCAG 2.x calls white on this mid orange a fail
  // and black a pass; APCA reads the opposite way round.
  it("disagrees with WCAG on a mid-tone fill", () => {
    const orange = "#e8590c";
    expect(textContrast("#ffffff", orange, "wcag")).toBeLessThan(TEXT_CONTRAST_MIN.wcag);
    expect(textContrast("#000000", orange, "wcag")).toBeGreaterThan(TEXT_CONTRAST_MIN.wcag);
    expect(textContrast("#ffffff", orange, "apca")).toBeGreaterThan(
      textContrast("#000000", orange, "apca"),
    );
  });
});
