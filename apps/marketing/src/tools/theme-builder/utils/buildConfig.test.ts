import { describe, it, expect } from "vitest";
import { typeSizeTokens, typeLeadingTokens, inverseToneSelector } from "@ui-organized/tokens";
import { DEFAULT_NEUTRAL_TINT, resolveSemanticColors } from "@ui-organized/utils";
import { themeJsonToCss } from "@ui-organized/react-vite";
import { useBuilderStore } from "../state/themeState";
import { buildThemeTokens, buildThemeJson, buildIconsModule, buildReadme } from "./buildConfig";
import { buildThemeCss } from "./buildCss";
import tokenContract from "../../../../../../packages/react/token-contract.json";

const state = () => useBuilderStore.getState();

/** Every `--name` the generated stylesheet declares, across all its blocks. */
function declaredVars(css: string): Set<string> {
  return new Set([...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]!));
}

describe("buildThemeTokens (DTCG)", () => {
  it("emits valid JSON", () => {
    expect(() => JSON.parse(buildThemeJson(state()))).not.toThrow();
  });

  it("captures both color modes as DTCG color tokens", () => {
    const t = buildThemeTokens(state()) as any;
    expect(t.color.light).toBeTruthy();
    expect(t.color.dark).toBeTruthy();
    // Semantic surface token nested by category.
    expect(t.color.dark.surface.base.$type).toBe("color");
    expect(typeof t.color.dark.surface.base.$value).toBe("string");
    // Light and dark reference different primitives for the base surface.
    expect(t.color.light.surface.base.$value).not.toBe(t.color.dark.surface.base.$value);
  });

  it("emits the full 24-step ramp for every used primitive family", () => {
    const t = buildThemeTokens(state()) as any;
    expect(t.primitive.color).toBeTruthy();
    // A used family ships all 24 shades, not just the referenced steps…
    expect(Object.keys(t.primitive.color.neutral)).toHaveLength(24);
    expect(Object.keys(t.primitive.color.brand)).toHaveLength(24);
    // …including steps the semantic map never references (e.g. neutral 700).
    expect(t.primitive.color.neutral["700"]).toBeTruthy();
    // Primitives carry resolved hex values.
    const swatch = Object.values(t.primitive.color.neutral)[0] as any;
    expect(swatch.$type).toBe("color");
    expect(swatch.$value).toMatch(/^#[0-9a-fA-F]{3,8}$/);
    // A functional family in use (status colors → crimson) ships its full ramp too.
    expect(Object.keys(t.primitive.color.crimson)).toHaveLength(24);
  });

  it("makes semantic colors reference primitives, with every alias resolvable", () => {
    const t = buildThemeTokens(state()) as any;
    // surface.base is a reference, not a baked hex.
    expect(t.color.dark.surface.base.$value).toMatch(/^\{primitive\.color\..+\}$/);

    // Walk every semantic leaf; each `{primitive.color.g.s}` alias must resolve.
    const aliasRe = /^\{primitive\.color\.([^.]+)\.([^.}]+)\}$/;
    const checkGroup = (group: any) => {
      for (const v of Object.values(group) as any[]) {
        if (v && typeof v.$value === "string") {
          const m = aliasRe.exec(v.$value);
          if (m) {
            const [, g, s] = m;
            expect(t.primitive.color[g], `missing primitive ${g}.${s}`).toBeTruthy();
            expect(t.primitive.color[g][s], `missing primitive ${g}.${s}`).toBeTruthy();
          }
        } else if (v && typeof v === "object") {
          checkGroup(v);
        }
      }
    };
    checkGroup(t.color.light);
    checkGroup(t.color.dark);
  });

  it("captures typography, spacing and radius with correct $types", () => {
    const t = buildThemeTokens(state()) as any;
    expect(t.type.font.heading.$type).toBe("fontFamily");
    expect(t.type.weight["body-heavy"].$type).toBe("fontWeight");
    expect(t.type.size["body-large"]).toMatchObject({ $type: "dimension", $value: "16px" });
    expect(t.spacing["space-01"].$type).toBe("dimension");
    expect(t["border-radius"]["04"].$type).toBe("dimension");
    // Derived control height: body-large leading (24px) + 2×space-01 (4).
    // The 1px border is excluded (drawn inside), matching a Figma frame.
    expect(t.component["control-height"].md).toMatchObject({ $type: "dimension", $value: "32px" });
  });

  it("emits the canonical design-system type scale by default (1:1 with @ui-organized/tokens)", () => {
    const t = buildThemeTokens(state()) as any;
    // Every size + leading in the default export equals the shipped token JSON,
    // so the builder opens identical to the design system (and auto-syncs when
    // the tokens change). Guards that the default export tracks the canonical
    // scale (body-medium 21px leading = 1.5× body, display-xlarge 64px size).
    for (const [step, px] of Object.entries(typeSizeTokens)) {
      expect(t.type.size[step].$value, `size ${step}`).toBe(`${px}px`);
    }
    for (const [step, px] of Object.entries(typeLeadingTokens)) {
      expect(t.type.leading[step].$value, `leading ${step}`).toBe(`${px}px`);
    }
    // Spelled out explicitly as an anchor against silent drift.
    expect(t.type.leading["body-medium"].$value).toBe("21px");
    expect(t.type.size["display-xlarge"].$value).toBe("64px");
  });

  it("captures icon settings under $extensions (not the token tree)", () => {
    // Set non-default icon params, like a user customizing the Icons tab.
    state().setIcons({ library: "tabler", baseSize: 32, baseStroke: 1.5, strokeAdjustment: true });
    const t = buildThemeTokens(state()) as any;
    const icons = t.$extensions["com.ui-organized.theme-builder"].icons;
    expect(icons).toMatchObject({
      library: "tabler",
      baseSize: 32,
      baseStroke: 1.5,
      strokeAdjustment: true,
      package: "@tabler/icons-react",
    });
    // Icons must NOT pollute the standard token groups.
    expect(t.icons).toBeUndefined();
  });
});

describe("tinted neutral export", () => {
  const resetNeutral = () => {
    state().setNeutralFamily("grey");
    state().setNeutralTint(DEFAULT_NEUTRAL_TINT);
  };

  /** Every `{primitive.color.g.s}` alias in both modes resolves to a primitive. */
  const expectAliasesResolvable = (t: any) => {
    const aliasRe = /^\{primitive\.color\.([^.]+)\.([^.}]+)\}$/;
    const checkGroup = (group: any) => {
      for (const v of Object.values(group) as any[]) {
        if (v && typeof v.$value === "string") {
          const m = aliasRe.exec(v.$value);
          if (m) {
            const [, g, st] = m;
            expect(t.primitive.color[g]?.[st], `missing primitive ${g}.${st}`).toBeTruthy();
          }
        } else if (v && typeof v === "object") {
          checkGroup(v);
        }
      }
    };
    checkGroup(t.color.light);
    checkGroup(t.color.dark);
  };

  it("keeps every alias resolvable with a custom tint", () => {
    resetNeutral();
    state().setNeutralColor("#3355ff");
    const t = buildThemeTokens(state()) as any;
    expectAliasesResolvable(t);
    // Surfaces still alias rather than baking a literal.
    expect(t.color.dark.surface.base.$value).toMatch(/^\{primitive\.color\..+\}$/);
    resetNeutral();
  });

  it("emits the full 24-step tinted neutral ramp", () => {
    resetNeutral();
    state().setNeutralColor("#3355ff");
    const t = buildThemeTokens(state()) as any;
    expect(Object.keys(t.primitive.color.neutral)).toHaveLength(24);
    // The ramp is tinted, not the authored grey.
    expect(t.primitive.color.neutral["400"].$value).not.toBe("#e9e9e9");
    resetNeutral();
  });

  it("records the tint in $extensions for round-tripping", () => {
    resetNeutral();
    state().setNeutralColor("#3355ff");
    state().setNeutralTint(0.041);
    const ext = (buildThemeTokens(state()) as any).$extensions["com.ui-organized.theme-builder"];
    expect(ext.neutral).toMatchObject({ mode: "custom", hex: "#3355ff", tint: 0.041 });
    // `family` is kept so a reader predating tinting still finds one.
    expect(typeof ext.neutral.family).toBe("string");
    resetNeutral();
  });

  it("names the tint in the stylesheet header", () => {
    resetNeutral();
    state().setNeutralColor("#3355ff");
    expect(buildThemeCss(state())).toContain("Neutral: custom #3355ff");
    resetNeutral();
  });

  it("leaves the untinted default byte-identical to authored grey", () => {
    resetNeutral();
    const t = buildThemeTokens(state()) as any;
    expect(t.primitive.color.neutral["400"].$value).toBe("#e9e9e9");
    expect(t.primitive.color.neutral["2400"].$value).toBe("#030303");
  });
});

describe("buildIconsModule", () => {
  it("carries the current icon settings", () => {
    state().setIcons({ library: "heroicons", baseSize: 20, baseStroke: 2, style: "solid" });
    const src = buildIconsModule(state());
    expect(src).toContain('library: "heroicons"');
    expect(src).toContain('style: "solid"');
    expect(src).toContain("baseSize: 20");
  });

  it("imports nothing, so every library can take it", () => {
    // It used to import IconConfig's type from @ui-organized/react, which failed
    // svelte-check, vue-tsc and ng build the moment the file was dropped into a
    // Svelte, Vue or Angular app. Before that it opened with an unused value
    // import, a hard error under the Vite React template's noUnusedLocals.
    const src = buildIconsModule(state());
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toMatch(/^import\b/m);
    expect(code).not.toContain("@ui-organized/react");
  });

  it("types the config instead of freezing it", () => {
    // `as const` gives literal types, so `useState(iconConfig.strokeAdjustment)`
    // infers useState<true> and rejects a (checked: boolean) => void handler.
    const src = buildIconsModule(state());
    expect(src).toContain("export interface ThemeIconConfig {");
    expect(src).toContain("export const iconConfig: ThemeIconConfig = {");
    expect(src).not.toContain("as const");
  });

  it("shows each library's mount, and the register line for the chosen set", () => {
    // The library imports no icon package itself, so the subpath import is not
    // optional advice: without it <Icon> renders nothing.
    state().setIcons({ library: "tabler" });
    const src = buildIconsModule(state());
    expect(src).toContain('import "@ui-organized/<react|svelte|vue|angular>/icons/tabler"');
    expect(src).toContain("<IconProvider {...iconConfig}>");
    expect(src).toContain(':icon-style="iconConfig.style"');
    expect(src).toContain("provideIconConfig(iconConfig)");
  });
});

describe("buildThemeCss", () => {
  it("declares every token @ui-organized/react consumes", () => {
    // THE regression test. The export previously re-skinned the whole semantic
    // layer but omitted --dimension-* and --z-index-*, which broke the sidebar
    // and every portalled overlay with a green build and a clean console. The
    // contract is derived from the library's own CSS, so this fails the moment a
    // component starts reading a token the export doesn't emit.
    // See packages/core/src/contract.ts (regenerate: `pnpm --filter @ui-organized/core gen:contract`).
    const declared = declaredVars(buildThemeCss(state()));
    const missing = tokenContract.tokens.filter((name) => !declared.has(name));
    expect(missing, "tokens the theme export fails to declare").toEqual([]);
  });

  it("declares the optional tokens too", () => {
    // A theme may leave these out and the components fall back, which is for
    // themes exported before each existed. A new export carries them: the solid
    // caution Tag needs its own fill to clear AA in dark mode.
    const declared = declaredVars(buildThemeCss(state()));
    const optional = Object.keys(tokenContract.optional);
    expect(optional.length).toBeGreaterThan(0);
    expect(optional.filter((name) => !declared.has(name))).toEqual([]);
  });

  it("puts the mode-independent layout constants on :root, not in a mode block", () => {
    const css = buildThemeCss(state());
    const root = css.slice(css.indexOf(":root"), css.indexOf('[data-theme="light"]'));
    expect(root).toContain("--dimension-06: 240px;");
    expect(root).toContain("--z-index-popover: 1200;");
    expect(root).toContain("--z-index-toast: 1400;");
  });

  it("ships both modes regardless of which one :root defaults to", () => {
    for (const mode of ["light", "dark", "system"] as const) {
      state().setExportDefaultMode(mode);
      const css = buildThemeCss(state());
      expect(css, mode).toContain('[data-theme="light"] {');
      expect(css, mode).toContain('[data-theme="dark"] {');
    }
  });

  it("puts the chosen default mode on bare :root", () => {
    const surfaceIn = (css: string, block: string) => {
      const start = css.indexOf(block);
      return /--color-surface-primary: (#[0-9a-fA-F]+)/.exec(css.slice(start))?.[1];
    };

    state().setExportDefaultMode("light");
    const lightDefault = buildThemeCss(state());
    expect(surfaceIn(lightDefault, ":root")).toBe(surfaceIn(lightDefault, '[data-theme="light"]'));

    state().setExportDefaultMode("dark");
    const darkDefault = buildThemeCss(state());
    expect(surfaceIn(darkDefault, ":root")).toBe(surfaceIn(darkDefault, '[data-theme="dark"]'));
  });

  it("lets an explicit data-theme beat the system preference", () => {
    state().setExportDefaultMode("system");
    const css = buildThemeCss(state());
    // Without `:not([data-theme])` this media query ties with [data-theme="light"]
    // on specificity and wins on source order, forcing a light island dark.
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain(":root:not([data-theme])");
    expect(css.indexOf("@media")).toBeLessThan(css.indexOf('[data-theme="light"] {'));
  });
});

describe("buildThemeCss — inverse tone", () => {
  /** `--name → value` of the first block whose selector is exactly `selector`. */
  const blockVars = (css: string, selector: string) => {
    const start = css.indexOf(`${selector} {`);
    expect(start, selector).toBeGreaterThanOrEqual(0);
    const body = css.slice(start + selector.length + 2, css.indexOf("}", start));
    return Object.fromEntries(
      [...body.matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+);/g)].map((m) => [
        m[1],
        m[2]!.trim(),
      ]),
    );
  };
  const withoutScheme = (vars: Record<string, string>) => {
    const { "color-scheme": _scheme, ...rest } = vars;
    return rest;
  };
  const resolved = (mode: "light" | "dark") =>
    resolveSemanticColors(mode, {
      brandRamp: state().brandRamp,
      neutralRamp: state().neutralRamp,
      brandShade: state().brandShade,
    });

  for (const [defaultMode, unthemedOn] of [
    ["light", "dark"],
    ["dark", "light"],
    ["system", "dark"],
  ] as const) {
    it(`gives inverse sections the other mode's colours (default ${defaultMode})`, () => {
      state().setExportDefaultMode(defaultMode);
      const css = buildThemeCss(state());
      for (const mode of ["light", "dark"] as const) {
        const selector = inverseToneSelector(mode, { unthemedRoot: mode === unthemedOn });
        const inverse = blockVars(css, selector);
        expect(inverse["color-scheme"], `${defaultMode}/${mode}`).toBe(mode);
        expect(withoutScheme(inverse), `${defaultMode}/${mode}`).toEqual(
          withoutScheme(blockVars(css, `[data-theme="${mode}"]`)),
        );
        expect(css.indexOf(`${selector} {`)).toBeGreaterThan(css.indexOf('[data-theme="dark"] {'));
      }
    });
  }

  it("matches resolveSemanticColors, the preview's source of truth", () => {
    state().setExportDefaultMode("light");
    const css = buildThemeCss(state());
    expect(
      withoutScheme(blockVars(css, inverseToneSelector("dark", { unthemedRoot: true }))),
    ).toEqual(resolved("dark"));
  });

  it("gives a system page's inverse sections the light colours under a dark OS, last", () => {
    state().setExportDefaultMode("system");
    const css = buildThemeCss(state());
    const media = css.lastIndexOf("@media (prefers-color-scheme: dark)");
    const tail = css.slice(media);
    expect(tail).toContain(':where(:root:not([data-theme])) [data-tone="inverse"] {');
    expect(tail).toContain("color-scheme: light;");
    expect(tail).toContain(
      `--color-surface-primary: ${resolved("light")["--color-surface-primary"]};`,
    );
    // Last in the file (nothing opens after its own two blocks), so it beats the
    // dark block's `:root:not([data-theme])` arm on order.
    expect(tail.match(/\{/g)).toHaveLength(2);
    expect(media).toBeGreaterThan(css.indexOf(inverseToneSelector("dark", { unthemedRoot: true })));
  });

  it("adds no media block outside system mode", () => {
    for (const mode of ["light", "dark"] as const) {
      state().setExportDefaultMode(mode);
      expect(buildThemeCss(state()), mode).not.toContain(
        ":where(:root:not([data-theme])) [data-tone",
      );
    }
  });
});

describe("buildReadme", () => {
  it("documents the import path that actually resolves", () => {
    // `@ui-organized/react/styles.css` shipped in this README for months and
    // fails the build on the first line — it wasn't an exports subpath.
    const readme = buildReadme(state());
    expect(readme).toContain("@ui-organized/react/styles");
    expect(readme).toContain("theme.css");
    // Order is the other half of the instruction, and was missing entirely.
    expect(readme).toMatch(/order/i);
  });

  it("describes the default mode the CSS actually emits", () => {
    state().setExportDefaultMode("dark");
    expect(buildReadme(state())).toContain('data-theme="dark"');
    state().setExportDefaultMode("light");
    expect(buildReadme(state())).toContain('data-theme="light"');
  });

  it("says which colour modes a brand that lacks some comes in", () => {
    // addBrand also moves the edit scope to the new brand, so restore it all:
    // a scope left on a mode that no longer exists swallows every later setter.
    const initial = useBuilderStore.getState();
    try {
      const { mode } = state().addBrand();
      state().setBrandColors(mode, { light: true, dark: false, highContrast: false });
      const readme = buildReadme(state());
      expect(readme).toContain("`brand-1` (Brand 1, only in `light`)");
      expect(readme).toMatch(/Dark on a light-only brand shows Light/);
    } finally {
      useBuilderStore.setState(initial, true);
    }
  });
});

describe("theme.json → CSS parity with @ui-organized/react-vite", () => {
  // The Vite plugin builds the stylesheet from theme.json alone; the builder
  // builds theme.css from its own state. They are two routes to one file, so a
  // format change on either side that the other doesn't follow fails here
  // rather than in someone's app. Compared block for block, below the header
  // comment (which names whichever tool wrote it).
  const body = (css: string) => css.slice(css.indexOf("*/") + 2);
  const fromJson = () => themeJsonToCss(JSON.parse(buildThemeJson(state())));

  it("writes the builder's theme.css from its theme.json, in every default mode", () => {
    for (const mode of ["light", "dark", "system"] as const) {
      state().setExportDefaultMode(mode);
      expect(declaredVars(fromJson()), mode).toEqual(declaredVars(buildThemeCss(state())));
      expect(body(fromJson()), mode).toBe(body(buildThemeCss(state())));
    }
  });

  it("holds for a custom brand, a tinted neutral and non-default scales", () => {
    const initial = useBuilderStore.getState();
    try {
      state().setBrandColor("#0f8f87");
      state().setNeutralColor("#3355ff");
      state().setNeutralTint(0.041);
      state().setHeadingFont("Oswald", { default: 300, emphasis: 400, strong: 600, heavy: 700 });
      state().setTypeScale(18, 1.333);
      state().setBodyLineHeight(1.6);
      state().setRadiusBase(6);
      state().setSpacingBase(5);
      for (const mode of ["light", "dark", "system"] as const) {
        state().setExportDefaultMode(mode);
        expect(body(fromJson()), mode).toBe(body(buildThemeCss(state())));
      }
    } finally {
      useBuilderStore.setState(initial, true);
    }
  });

  // Mars 1300 takes a dark label under WCAG and a light one under APCA, so the
  // JSON only matches the stylesheet if both were resolved under APCA.
  it("holds under APCA, where the labels differ from WCAG's", () => {
    const initial = useBuilderStore.getState();
    try {
      state().setBrandFamily("mars");
      state().setBrandShade("1300");
      const wcagCss = buildThemeCss(state());
      state().setContrastStandard("apca");
      expect(body(buildThemeCss(state()))).not.toBe(body(wcagCss));
      expect(body(fromJson())).toBe(body(buildThemeCss(state())));
      expect(buildThemeCss(state())).toContain("Contrast: APCA (Lc 60)");
    } finally {
      useBuilderStore.setState(initial, true);
    }
  });
});
