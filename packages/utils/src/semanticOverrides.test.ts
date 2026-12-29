import { describe, expect, it } from "vitest";
import {
  CONTRAST_PAIRS,
  contrastRatio,
  getCoreFamily,
  resolveSemanticColors,
  resolveSemanticRefs,
} from "./index.js";

const theme = { brandRamp: getCoreFamily("mars"), neutralRamp: getCoreFamily("grey") };
const resolve = (overrides: Record<string, string>, extra = {}) =>
  resolveSemanticColors("light", { ...theme, ...extra, overrides });

describe("colour overrides", () => {
  it("change nothing when there are none", () => {
    for (const mode of ["light", "dark"] as const) {
      expect(resolveSemanticColors(mode, { ...theme, overrides: {} })).toEqual(
        resolveSemanticColors(mode, theme),
      );
    }
  });

  it("take a ramp step, keeping the link to its primitive", () => {
    const overrides = { "--color-border-primary": "brand.600" };
    expect(resolve(overrides)["--color-border-primary"]).toBe(theme.brandRamp["600"]!.hex);
    expect(
      resolveSemanticRefs("light", { ...theme, overrides })["--color-border-primary"],
    ).toMatchObject({ kind: "alias", group: "brand", step: "600" });
  });

  it("follow the theme's own ramps when those change", () => {
    const brandRamp = getCoreFamily("lapis");
    const out = resolve({ "--color-border-primary": "brand.600" }, { brandRamp });
    expect(out["--color-border-primary"]).toBe(brandRamp["600"]!.hex);
  });

  it("take a literal, written the way the resolver writes one", () => {
    const out = resolve({
      "--color-shadow": "#00000080",
      "--color-border-primary": "#ABC",
      "--color-border-secondary": "rgb(1 2 3)",
      // An overlay's own alpha replaces the one the resolver would add.
      "--color-interactive-ui-hover": "rgba(10, 20, 30, 0.5)",
    });
    expect(out["--color-shadow"]).toBe("rgba(0, 0, 0, 0.502)");
    expect(out["--color-border-primary"]).toBe("#aabbcc");
    expect(out["--color-border-secondary"]).toBe("#010203");
    expect(out["--color-interactive-ui-hover"]).toBe("rgba(10, 20, 30, 0.5)");
  });

  it("ignore an unknown token, an unknown step and a value that isn't a colour", () => {
    const plain = resolveSemanticColors("light", theme);
    expect(
      resolve({
        "--color-nope": "#000000",
        "--color-border-primary": "grey.5",
        "--color-border-secondary": "red; } body { display: none",
        "--color-content-primary": "nosuch.1400",
        // Everything is read against the surfaces, so they stay opaque.
        "--color-surface-base": "rgba(0, 0, 0, 0.5)",
      }),
    ).toEqual(plain);
  });

  it("resolve whatever step or color a surface is put on", () => {
    for (const mode of ["light", "dark"] as const) {
      for (const step of [...Object.keys(theme.neutralRamp).map((s) => `grey.${s}`), "#ff00ff"]) {
        const overrides = {
          "--color-surface-base": step,
          "--color-surface-primary": step,
          "--color-surface-secondary": step,
        };
        for (const contrast of ["standard", "high"] as const) {
          const out = resolveSemanticColors(mode, { ...theme, contrast, overrides });
          for (const [name, value] of Object.entries(out)) {
            expect(value, `${mode} ${step} ${name}`).toMatch(/^(#[0-9a-f]{6,8}|rgba?\([\d., ]+\))$/i);
          }
        }
      }
    }
  });

  it("choose the button label for a primary fill picked by hand", () => {
    for (const fill of ["#fff200", "#101010", "crimson.300", "crimson.1900"]) {
      const out = resolve({ "--color-interactive-primary-default": fill });
      expect(
        contrastRatio(
          out["--color-interactive-contents"]!,
          out["--color-interactive-primary-default"]!,
        ),
      ).toBeGreaterThanOrEqual(4.5);
      expect(out["--brand"]).toBe(out["--color-interactive-primary-default"]);
    }
  });

  it("hold at standard contrast and still reach the high contrast floors", () => {
    const overrides = { "--color-content-secondary": "grey.900" };
    expect(resolve(overrides)["--color-content-secondary"]).toBe(theme.neutralRamp["900"]!.hex);
    const high = resolve(overrides, { contrast: "high" });
    const pair = CONTRAST_PAIRS.find((p) => p.fg === "--color-content-secondary")!;
    for (const bg of pair.bgs) {
      expect(contrastRatio(high[pair.fg]!, high[bg]!)).toBeGreaterThanOrEqual(pair.high!);
    }
  });
});
