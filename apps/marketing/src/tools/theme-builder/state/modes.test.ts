import { describe, it, expect, beforeEach } from "vitest";
import { calculateTypeScale, generateSpacingScale } from "@ui-organized/utils";
import { implicitV1Groups } from "@ui-organized/tokens/theme-document";
import { baseState, useBuilderStore } from "./themeState";
import { buildThemeTokens } from "../utils/buildConfig";

const s = () => useBuilderStore.getState();
const initial = useBuilderStore.getState();

beforeEach(() => useBuilderStore.setState(initial, true));

describe("the store's modes", () => {
  it("starts as a Light/Dark theme, editing the base, previewing light", () => {
    expect(s().modeGroups).toEqual(implicitV1Groups("light"));
    expect(s().editScope).toBeNull();
    expect(s().previewSelection).toEqual({ theme: "light" });
    expect(s().preview.scheme).toBe("light");
    // The flat fields are the base, derived.
    expect(s().spacingBaseUnit).toBe(s().base.spacingBaseUnit);
    expect(s().preview.brandRamp).toBe(s().brandRamp);
  });

  it("writes an edit in a mode's scope to its overrides, not the base", () => {
    s().setEditScope({ group: "theme", mode: "dark" });
    s().setSpacingBase(6);
    expect(s().base.spacingBaseUnit).toBe(4);
    expect(s().modeGroups[0]!.modes[1]!.overrides).toEqual({ spacingBaseUnit: 6 });
    // The panels show the scope…
    expect(s().spacingBaseUnit).toBe(6);
    expect(s().spacingScale).toEqual(generateSpacingScale(6));
    // …and the base again once the scope is lifted.
    s().setEditScope(null);
    expect(s().spacingBaseUnit).toBe(4);
  });

  it("edits the base when the scope is a group's default mode", () => {
    s().setEditScope({ group: "theme", mode: "light" });
    s().setRadiusBase(8);
    expect(s().base.radiusBase).toBe(8);
    expect(s().modeGroups[0]!.modes[0]!.overrides).toBeUndefined();
  });

  it("ignores a scope that names no mode", () => {
    s().setEditScope({ group: "brand", mode: "globex" });
    expect(s().editScope).toBeNull();
  });

  it("previews a combination whatever the panels edit", () => {
    s().setEditScope({ group: "theme", mode: "dark" });
    s().setSpacingBase(6);
    s().setEditScope(null);
    expect(s().preview.spacingBaseUnit).toBe(4);
    s().setPreviewMode("dark");
    expect(s().previewSelection).toEqual({ theme: "dark" });
    expect(s().previewMode).toBe("dark");
    expect(s().preview.scheme).toBe("dark");
    expect(s().preview.spacingScale).toEqual(generateSpacingScale(6));
    // The panels still show the base.
    expect(s().spacingBaseUnit).toBe(4);
  });

  it("recomputes the type steps only for a mode that overrides the type scale", () => {
    s().setEditScope({ group: "theme", mode: "dark" });
    s().setTypeScale(18, 1.333);
    expect(s().typeScaleSteps).toEqual(calculateTypeScale(18, 1.333));
    expect(s().modeGroups[0]!.modes[1]!.overrides).toMatchObject({
      typeScaleBase: 18,
      typeScaleRatio: 1.333,
      typeScaleMode: "custom",
    });
    // A mode stores inputs, never the steps they produce.
    expect(s().modeGroups[0]!.modes[1]!.overrides).not.toHaveProperty("typeScaleSteps");
    s().setEditScope(null);
    expect(s().typeScaleSteps).toEqual(initial.typeScaleSteps);
  });

  it("keeps the colour group in step with the export default", () => {
    s().setExportDefaultMode("system");
    expect(s().modeGroups).toEqual(implicitV1Groups("system"));
    s().setExportDefaultMode("dark");
    expect(s().modeGroups).toEqual(implicitV1Groups("dark"));
  });

  it("exports the base whichever mode the panels are editing", () => {
    s().setEditScope({ group: "theme", mode: "dark" });
    s().setSpacingBase(6);
    // Dark's spacing now differs, so spacing varies by colour mode.
    const tokens = buildThemeTokens(baseState(s())) as {
      spacing: Record<string, Record<string, { $value: string }>>;
    };
    expect(tokens.spacing.light!["space-01"]!.$value).toBe("4px");
    expect(tokens.spacing.dark!["space-01"]!.$value).toBe("6px");
    expect(buildThemeTokens(baseState(s()))).toEqual(buildThemeTokens({ ...s(), editScope: null }));
    expect(baseState({ ...s(), editScope: null })).toEqual({ ...s(), editScope: null });
  });

  it("starts a loaded theme on the base with the file's colour default", () => {
    s().setSpacingBase(6);
    s().setExportDefaultMode("system");
    const lightDark = buildThemeTokens(baseState(s()));
    s().setEditScope({ group: "theme", mode: "dark" });
    s().setRadiusBase(9);
    const exported = buildThemeTokens(baseState(s()));
    const groups = s().modeGroups;

    useBuilderStore.setState(initial, true);
    s().setPreviewMode("dark");
    expect(s().loadFromThemeJson(lightDark)).toEqual([]);
    expect(s().modeGroups).toEqual(implicitV1Groups("system"));
    expect(s().exportDefaultMode).toBe("system");

    useBuilderStore.setState(initial, true);
    s().setPreviewMode("dark");
    expect(s().loadFromThemeJson(exported)).toEqual([]);
    expect(s().editScope).toBeNull();
    expect(s().modeGroups).toEqual(groups);
    expect(s().exportDefaultMode).toBe("system");
    expect(s().previewSelection).toEqual({ theme: "dark" });
    expect(s().base.spacingBaseUnit).toBe(6);
    // Dark's override comes back as an override, not as the base.
    expect(s().base.radiusBase).toBe(4);
    expect(s().preview.radiusBase).toBe(9);
  });

  it("keeps derived values' identity across edits that don't touch them", () => {
    const ramp = s().brandRamp;
    s().setSpacingBase(8);
    expect(s().brandRamp).toBe(ramp);
    expect(s().preview.neutralRamp).toBe(s().neutralRamp);
  });
});
