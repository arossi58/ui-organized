import { afterEach, describe, expect, it } from "vitest";
import { CONTRAST_PAIRS, contrastRatio } from "@ui-organized/utils";
import { baseState, useBuilderStore } from "./themeState";
import { THEME_PRESETS } from "./presets";
import { buildThemeTokens } from "../utils/buildConfig";
import { buildThemeCss } from "../utils/buildCss";
import { COLOR_ROLE_GROUPS, contrastProblems, roleLabel } from "../utils/colorRoles";
import { computeAllPreviewVars } from "../utils/semanticMapping";
import { FALLBACK_FONTS, getAvailableWeights } from "../hooks/useGoogleFonts";
import { getAccessibleShades } from "../utils/accessibleShades";

const initial = useBuilderStore.getState();
const s = () => useBuilderStore.getState();
/* eslint-disable-next-line @typescript-eslint/no-explicit-any */
const exported = () => JSON.parse(JSON.stringify(buildThemeTokens(baseState(s())))) as any;
const ext = (theme: ReturnType<typeof exported>) =>
  theme.$extensions["com.ui-organized.theme-builder"];
const vars = (mode: "light" | "dark" = "light") =>
  computeAllPreviewVars({
    ...s().preview,
    shape: s().preview,
    colorOverrides: s().preview.colorOverrides[mode],
    mode,
  });

afterEach(() => useBuilderStore.setState(initial, true));

describe("advanced settings", () => {
  it("leave no trace in a theme that uses none", () => {
    expect(ext(exported()).advanced).toBeUndefined();
  });

  it("round-trip through theme.json", () => {
    s().setShape({
      controlShape: "pill",
      controlSize: "compact",
      popupRadius: 20,
      borderWidth: 1.5,
      shadowX: -3,
      shadowY: 0,
      shadowBlur: 40,
    });
    s().setColorOverride("light", "--color-border-primary", "brand.600");
    s().setColorOverride("dark", "--color-shadow", "rgba(1, 2, 3, 0.4)");
    const theme = exported();
    useBuilderStore.setState(initial, true);

    expect(s().loadFromThemeJson(theme)).toEqual([]);
    expect(exported()).toEqual(theme);
    expect(s().popupRadius).toBe(20);
    expect(s().colorOverrides.light).toEqual({ "--color-border-primary": "brand.600" });
  });

  it("go back to the default when a theme without them is loaded", () => {
    const plain = exported();
    s().setShape({ controlShape: "pill", borderWidth: 3 });
    s().setColorOverride("light", "--color-border-primary", "#123456");
    expect(s().loadFromThemeJson(plain)).toEqual([]);
    expect(exported()).toEqual(plain);
  });

  it("reach the stylesheet, each where it belongs", () => {
    s().setShape({ borderWidth: 2, shadowX: 4 });
    s().setColorOverride("dark", "--color-shadow", "#ffffff");
    const css = buildThemeCss(s());
    expect(css).toContain("--border-width: 2px;");
    expect(css).toContain("--shadow-x: 4px;");
    expect(css.match(/--color-shadow: #ffffff;/g)?.length).toBeGreaterThan(0);
    expect(css).toContain("--color-shadow: rgba(0, 0, 0, 0.25);");
  });

  it("keep popups a box when controls are pills", () => {
    s().setShape({ controlShape: "pill" });
    expect(vars()["--radius-interactive"]).toBe("9999px");
    expect(vars()["--radius-popup"]).toBe("12px");
    s().setShape({ controlShape: "square" });
    expect(vars()["--radius-popup"]).toBe("0px");
  });

  it("never make a control shorter than a 24px target", () => {
    s().setShape({ controlSize: "compact" });
    expect(parseFloat(vars()["--control-height-sm"]!)).toBeGreaterThanOrEqual(24);
  });

  it("belong to the brand being edited", () => {
    const scope = s().addBrand();
    s().setShape({ controlShape: "pill" });
    s().setColorOverride("light", "--color-border-primary", "brand.600");
    expect(s().base.controlShape).toBe("rounded");
    expect(s().base.colorOverrides).toEqual({});
    const theme = exported();
    expect(theme.component.default.radius.interactive.$value).toBe("8px");
    expect(theme.component[scope.mode].radius.interactive.$value).toBe("9999px");

    useBuilderStore.setState(initial, true);
    expect(s().loadFromThemeJson(theme)).toEqual([]);
    expect(exported()).toEqual(theme);
  });

  it("record a default in a brand imported from a theme that has it", () => {
    const plain = exported();
    s().setShape({ controlShape: "pill" });
    const { group, mode } = s().importAsMode(plain, { group: "brand" });
    const added = s().modeGroups.find((g) => g.id === group)!.modes.find((m) => m.id === mode)!;
    expect(added.overrides).toEqual({ controlShape: "rounded" });
  });

  it("hand the primary button back when its shade is picked", () => {
    s().setColorOverride("light", "--color-interactive-primary-default", "#123456");
    s().setColorOverride("light", "--color-border-primary", "#123456");
    s().setBrandShade("1500");
    expect(s().colorOverrides).toEqual({ light: { "--color-border-primary": "#123456" } });
  });
});

describe("color roles", () => {
  it("are all colors the theme has", () => {
    const colors = vars();
    for (const { roles } of COLOR_ROLE_GROUPS) {
      for (const { token } of roles) expect(colors[token], token).toBeDefined();
    }
  });

  it("have a plain name for everything a contrast problem can mention", () => {
    for (const pair of CONTRAST_PAIRS.filter((p) => p.standard !== null)) {
      for (const token of [pair.fg, ...pair.bgs]) {
        expect(roleLabel(token), token).not.toMatch(/^color-/);
      }
    }
  });

  it("name what a pick makes hard to read", () => {
    expect(contrastProblems("--color-content-primary", vars())).toEqual([]);
    s().setColorOverride("light", "--color-content-primary", "grey.600");
    expect(contrastProblems("--color-content-primary", vars()).length).toBe(3);
    // From the other side too: a surface text can't be read on.
    expect(
      contrastProblems("--color-surface-base", vars()).some((p) => p.fg === "--color-content-primary"),
    ).toBe(true);
  });
});

describe("pre-made themes", () => {
  for (const preset of THEME_PRESETS) {
    describe(preset.name, () => {
      it("holds every contrast floor in both modes", () => {
        s().applyPreset(preset);
        for (const mode of ["light", "dark"] as const) {
          const colors = vars(mode);
          for (const pair of CONTRAST_PAIRS) {
            if (pair.standard === null) continue;
            for (const bg of pair.bgs) {
              expect(
                contrastRatio(colors[pair.fg]!, colors[bg]!),
                `${mode}: ${pair.fg} on ${bg}`,
              ).toBeGreaterThanOrEqual(pair.standard);
            }
          }
        }
      });

      it("round-trips, on a shade and fonts the controls offer", () => {
        s().applyPreset(preset);
        const theme = exported();
        expect(getAccessibleShades(s().brandRamp, s().neutralRamp, "wcag")).toContain(s().brandShade);
        for (const role of ["heading", "body"] as const) {
          const font = FALLBACK_FONTS.find((f) => f.family === s()[`${role}Family`])!;
          const available = getAvailableWeights(font);
          // The default Inter lists the weights it declares until the Type section opens.
          if (preset.inputs[`${role}Family`]) expect(s()[`${role}FontAvailable`]).toEqual(available);
          for (const w of Object.values(s()[`${role}Weights`])) expect(available).toContain(w);
        }
        useBuilderStore.setState(initial, true);
        expect(s().loadFromThemeJson(theme)).toEqual([]);
        expect(exported()).toEqual(theme);
      });
    });
  }

  it("keep the theme's brands, and can be undone", () => {
    s().addBrand();
    s().setBrandFamily("lapis");
    s().setThemeName("Mine");
    const before = exported();
    const undo = s().applyPreset(THEME_PRESETS.find((p) => p.id === "brutalist")!);
    expect(s().themeName).toBe("Mine");
    expect(s().base.borderWidth).toBe(2);
    expect(s().modeGroups.find((g) => g.kind === "brand")).toBeDefined();
    undo();
    expect(exported()).toEqual(before);
  });

  it("name a theme that has no name of its own", () => {
    s().applyPreset(THEME_PRESETS[1]!);
    expect(s().themeName).toBe("Soft");
    s().applyPreset(THEME_PRESETS[2]!);
    expect(s().themeName).toBe("Sharp");
    s().applyPreset(THEME_PRESETS[0]!);
    expect(s().themeName).toBe("My Theme");
  });
});
