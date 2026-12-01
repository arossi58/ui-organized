import { describe, it, expect } from "vitest";
import { CORE_STEPS, NEUTRAL_FAMILY_NAMES, getCoreFamily, parseToOklch } from "@ui-organized/utils";
import { DEFAULT_PALETTE, refreshDesignSystemColors } from "./defaultPalette";

const titleCase = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);
const entry = (name: string) => DEFAULT_PALETTE.find((c) => c.name === titleCase(name))!;

describe("DEFAULT_PALETTE", () => {
  it("mirrors the design system's derived neutral ramps", () => {
    for (const name of NEUTRAL_FAMILY_NAMES) {
      const ramp = getCoreFamily(name);
      expect(entry(name).customStops, name).toEqual(CORE_STEPS.map((s) => ramp[s]!.hex));
    }
  });

  it("gives every neutral grey's lightness, so its surfaces match grey's", () => {
    // The surface tokens (light 100/200/300, dark 2100/2200/2300) sit on fixed
    // steps, so a neutral is only correct for them if each step is exactly as
    // light as grey's — tinted light steps used to come out up to 0.02 darker.
    const grey = entry("grey").customStops;
    for (const name of NEUTRAL_FAMILY_NAMES) {
      entry(name).customStops.forEach((hex: string, i: number) => {
        const delta = Math.abs(parseToOklch(hex).l - parseToOklch(grey[i]!).l);
        expect(delta, `${name}.${CORE_STEPS[i]}`).toBeLessThanOrEqual(0.005);
      });
    }
  });
});

describe("refreshDesignSystemColors", () => {
  const flint = entry("flint");

  it("brings a stale snapshot of an untouched design-system color up to date", () => {
    const stale = {
      ...flint,
      color: "#000000",
      customStops: flint.customStops.map(() => "#000000"),
    };
    const [refreshed] = refreshDesignSystemColors([stale]);
    expect(refreshed).toEqual(flint);
  });

  it("leaves a color the user edited alone", () => {
    const edited = { id: flint.id, name: flint.name, color: "#123456", customStops: undefined };
    expect(refreshDesignSystemColors([edited])[0]).toBe(edited);
  });

  it("leaves a renamed color alone", () => {
    const renamed = { ...flint, name: "My slate" };
    expect(refreshDesignSystemColors([renamed])[0]).toBe(renamed);
  });

  it("leaves colors that are not design-system entries alone", () => {
    const own = { id: 999, name: "Blue", color: "#3b82f6" };
    // Same id and name as a default, but a published 11-stop scale.
    const preset = { ...flint, customStops: flint.customStops.slice(0, 11) };
    expect(refreshDesignSystemColors([own, preset])).toEqual([own, preset]);
  });
});
