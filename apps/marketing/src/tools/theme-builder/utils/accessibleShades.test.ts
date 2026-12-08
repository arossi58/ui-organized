import { describe, it, expect } from "vitest";
import {
  BRAND_FAMILY_NAMES,
  generateColorRamp,
  getCoreFamily,
  resolveSemanticColors,
} from "@ui-organized/utils";
import {
  getAccessibleShades,
  isAccessiblePrimary,
  pickAccessibleShade,
  primaryLabelFor,
  PRIMARY_MIN_STEP,
  readContrast,
} from "./accessibleShades";

describe("getAccessibleShades", () => {
  it("returns a non-empty band for a curated brand family", () => {
    const shades = getAccessibleShades(getCoreFamily("mars"));
    expect(shades.length).toBeGreaterThan(0);
    expect(shades).toContain("1400"); // the curated default stays selectable
  });

  it("keeps the default 1400 selectable for every brand, light ones included", () => {
    for (const name of BRAND_FAMILY_NAMES) {
      expect(getAccessibleShades(getCoreFamily(name)), name).toContain("1400");
    }
  });

  it("every returned shade reads with the label the resolver gives it", () => {
    const ramp = getCoreFamily("mars");
    for (const step of getAccessibleShades(ramp)) {
      expect(isAccessiblePrimary(ramp[step]?.hex)).toBe(true);
      expect(primaryLabelFor(ramp[step]!.hex).ratio).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("never offers the pale tint steps", () => {
    const ramp = getCoreFamily("mars");
    const min = Number(PRIMARY_MIN_STEP);
    expect(getAccessibleShades(ramp).every((s) => Number(s) >= min)).toBe(true);
  });
});

describe("primaryLabelFor", () => {
  it("matches the label the resolver actually emits", () => {
    const neutralRamp = getCoreFamily("grey");
    for (const name of ["mars", "candlelight", "lapis", "emerald"]) {
      const brandRamp = getCoreFamily(name);
      const vars = resolveSemanticColors("light", { brandRamp, neutralRamp });
      expect(primaryLabelFor(brandRamp["1400"]!.hex).hex, name).toBe(vars["--color-interactive-contents"]);
    }
  });

  it("puts a dark label on a light brand", () => {
    expect(primaryLabelFor(getCoreFamily("candlelight")["1400"]!.hex).ref).toBe("grey.2400");
    expect(primaryLabelFor(getCoreFamily("mars")["1400"]!.hex).ref).toBe("grey.100");
  });
});

describe("pickAccessibleShade", () => {
  it("keeps the preferred shade when it is already accessible", () => {
    expect(pickAccessibleShade(getCoreFamily("mars"), "1400")).toBe("1400");
    // A light brand no longer gets pushed dark: its 1400 reads under a dark label.
    expect(pickAccessibleShade(getCoreFamily("candlelight"), "1400")).toBe("1400");
  });

  it("snaps to an accessible shade when the preferred one is inaccessible", () => {
    const ramp = getCoreFamily("mars");
    // A near-white tint step is never offered as a primary.
    const picked = pickAccessibleShade(ramp, "200");
    expect(picked).not.toBe("200");
    expect(getAccessibleShades(ramp)).toContain(picked);
    expect(isAccessiblePrimary(ramp[picked]?.hex)).toBe(true);
  });

  it("always resolves to an accessible shade across many custom hues", () => {
    for (const hex of ["#ff0000", "#00ff00", "#0000ff", "#ffe000", "#00ffff", "#ff00ff"]) {
      const ramp = generateColorRamp(hex);
      const picked = pickAccessibleShade(ramp, "1400");
      expect(isAccessiblePrimary(ramp[picked]?.hex)).toBe(true);
    }
  });
});

describe("under APCA", () => {
  const grey = getCoreFamily("grey");

  it("offers only shades whose label clears Lc 60, and that label is the one the resolver emits", () => {
    for (const name of BRAND_FAMILY_NAMES) {
      const brandRamp = getCoreFamily(name);
      for (const step of getAccessibleShades(brandRamp, grey, "apca")) {
        const label = primaryLabelFor(brandRamp[step]!.hex, grey, "apca");
        expect(Math.abs(label.lc), `${name} ${step}`).toBeGreaterThanOrEqual(60);
        const vars = resolveSemanticColors("light", {
          brandRamp,
          neutralRamp: grey,
          brandShade: step,
          contrastStandard: "apca",
        });
        expect(label.hex, `${name} ${step}`).toBe(vars["--color-interactive-contents"]);
      }
    }
  });

  // The two standards disagree on mid-tones in both directions, which is why
  // the picker's band has to follow the switch.
  it("offers shades WCAG rejects, and rejects shades WCAG offers", () => {
    const passion = getCoreFamily("passion");
    expect(getAccessibleShades(passion, grey, "wcag")).not.toContain("1200");
    expect(getAccessibleShades(passion, grey, "apca")).toContain("1200");

    const lime = getCoreFamily("lime");
    expect(getAccessibleShades(lime, grey, "wcag")).toContain("1400");
    expect(getAccessibleShades(lime, grey, "apca")).not.toContain("1400");
  });
});

describe("readContrast", () => {
  const mars = getCoreFamily("mars")["1400"]!.hex;

  it("writes WCAG as a ratio and APCA as Lc", () => {
    expect(readContrast(primaryLabelFor(mars), "wcag").display).toMatch(/^\d+\.\d{2}:1$/);
    expect(readContrast(primaryLabelFor(mars, undefined, "apca"), "apca").display).toMatch(/^Lc \d+$/);
  });

  // Rounding to nearest wrote lime 1400's Lc 59.6 as "Lc 60 (below Lc 60)".
  it("rounds down, so a failing figure never reads as the threshold", () => {
    const label = { ...primaryLabelFor(mars), lc: -59.6, ratio: 4.497 };
    expect(readContrast(label, "apca")).toMatchObject({ display: "Lc 59", grade: null });
    expect(readContrast(label, "wcag")).toMatchObject({ display: "4.49:1", grade: null });
  });

  it("grades a light label by the magnitude of its negative Lc", () => {
    const label = primaryLabelFor(mars, undefined, "apca");
    expect(label.lc).toBeLessThan(0); // near-white on the fill: reverse polarity
    expect(readContrast(label, "apca").grade).not.toBeNull();
  });
});
