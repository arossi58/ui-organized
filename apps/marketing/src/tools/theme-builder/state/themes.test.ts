import { beforeEach, describe, expect, it } from "vitest";
import {
  COLOR_GROUP_ID,
  findGroup,
  readThemeDocument,
  type ModeGroup,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore } from "./themeState";
import { colorMenu, colorMenuLabel, colorMenuValue, editScopeFor } from "./themes";
import {
  brandColorModes,
  brandColors,
  contrastPartner,
  isHighContrast,
  normalizeModes,
  withColorMedia,
} from "./colorModes";
import { buildThemeTokens } from "../utils/buildConfig";

const s = () => useBuilderStore.getState();
const initial = useBuilderStore.getState();

beforeEach(() => useBuilderStore.setState(initial, true));

const color = () => findGroup(s().modeGroups, COLOR_GROUP_ID)!;
const brands = () => s().modeGroups.find((g) => g.kind === "brand")!;
const ids = (group: ModeGroup) => group.modes.map((m) => m.id);
const menu = () => colorMenu(s().modeGroups).map((g) => [g.label, g.options.map((o) => o.label)]);

describe("the Color menu", () => {
  it("lists a Light/Dark theme as Default Light and Default Dark", () => {
    expect(menu()).toEqual([["Default", ["Light", "Dark"]]]);
    expect(colorMenuLabel(s().modeGroups, s().previewSelection)).toBe("Default Light");
  });

  it("lists each brand's colour modes under its name, high contrast left to the eye", () => {
    s().addBrand();
    s().setBrandColors("brand-1", { light: true, dark: false, highContrast: true });
    expect(menu()).toEqual([
      ["Default", ["Light", "Dark"]],
      ["Brand 1", ["Light"]],
    ]);
  });

  it("shows a high-contrast mode as its standard partner", () => {
    s().setBrandColors(undefined, { light: true, dark: true, highContrast: true });
    s().switchTheme({ [COLOR_GROUP_ID]: "dark-high-contrast" });
    expect(colorMenuLabel(s().modeGroups, s().previewSelection)).toBe("Default Dark");
    expect(colorMenuValue(s().modeGroups, s().previewSelection)).toBe("|dark");
    expect(isHighContrast(s().modeGroups, s().previewSelection)).toBe(true);
  });
});

describe("switchTheme", () => {
  it("shows a brand and edits it, in whichever colour mode", () => {
    const { group, mode } = s().addBrand();
    s().switchTheme({ [group]: mode, [COLOR_GROUP_ID]: "dark" });
    expect(s().previewMode).toBe("dark");
    expect(s().editScope).toEqual({ group, mode });
    expect(colorMenuLabel(s().modeGroups, s().previewSelection)).toBe("Brand 1 Dark");
  });

  it("edits the base for the default brand, so Dark only changes the preview", () => {
    const { group } = s().addBrand();
    s().switchTheme({ [group]: "default", [COLOR_GROUP_ID]: "dark" });
    expect(s().editScope).toBeNull();
  });

  it("edits the density picked, and keeps what it edits when only the colour changes", () => {
    const brand = s().addBrand();
    const density = s().addDensity();
    s().switchTheme({ [density.group]: density.mode });
    expect(s().editScope).toEqual(density);
    s().switchTheme({ [COLOR_GROUP_ID]: "dark" });
    expect(s().editScope).toEqual(density);
    s().switchTheme({ [brand.group]: brand.mode, [COLOR_GROUP_ID]: "light" });
    expect(s().editScope).toEqual(brand);
  });

  it("shows a brand's nearest colour mode when asked for one it lacks", () => {
    const { group, mode } = s().addBrand();
    s().setBrandColors(mode, { light: true, dark: false, highContrast: false });
    s().switchTheme({ [group]: mode, [COLOR_GROUP_ID]: "dark" });
    expect(s().previewSelection[COLOR_GROUP_ID]).toBe("light");
  });

  it("edits a colour mode only from the Themes page", () => {
    expect(editScopeFor(s().modeGroups, { [COLOR_GROUP_ID]: "dark" })).toBeNull();
  });
});

describe("brands", () => {
  it("make the Brand group with the theme as Default, and switch to Brand 1", () => {
    const { group, mode } = s().addBrand();
    expect(brands().kind).toBe("brand");
    expect(brands().modes.map((m) => m.name)).toEqual(["Default", "Brand 1"]);
    expect(s().editScope).toEqual({ group, mode });
    expect(s().previewSelection[group]).toBe(mode);
  });

  it("add to the Brand group once there is one", () => {
    const first = s().addBrand();
    const second = s().addBrand();
    expect(second.group).toBe(first.group);
    expect(brands().modes.map((m) => m.name)).toEqual(["Default", "Brand 1", "Brand 2"]);
    expect(s().modeGroups.filter((g) => g.kind === "brand")).toHaveLength(1);
  });

  it("take their attribute value from their name", () => {
    const { mode } = s().addBrand();
    s().renameBrand(mode, "Globex Corp");
    expect(brands().modes[1]).toMatchObject({ id: "globex-corp", name: "Globex Corp" });
    expect(s().editScope).toEqual({ group: brands().id, mode: "globex-corp" });
  });

  it("go with their group when the last one but the default is deleted", () => {
    const { group, mode } = s().addBrand();
    s().deleteMode(group, mode);
    expect(s().modeGroups.map((g) => g.id)).toEqual([COLOR_GROUP_ID]);
    expect(s().editScope).toBeNull();
  });
});

describe("a brand's colour modes", () => {
  it("drop Dark from the theme when it is the only brand", () => {
    s().setBrandColors(undefined, { light: true, dark: false, highContrast: false });
    expect(ids(color())).toEqual(["light"]);
    expect(brandColors(s().modeGroups)).toEqual({
      light: true,
      dark: false,
      highContrast: false,
    });
  });

  it("restrict one brand without touching the others, and export only what each has", () => {
    const { mode } = s().addBrand();
    s().setBrandColors(mode, { light: true, dark: false, highContrast: false });
    expect(ids(color())).toEqual(["light", "dark"]);
    expect(brands().modes[1]!.colorModes).toEqual(["light"]);
    expect(brandColorModes(s().modeGroups).map((m) => m.id)).toEqual(["light", "dark"]);

    const doc = buildThemeTokens(s()) as Record<string, any>;
    expect(Object.keys(doc.color[mode])).toEqual(["light"]);
    expect(Object.keys(doc.color.default)).toEqual(["light", "dark"]);
    expect(() => readThemeDocument(doc)).not.toThrow();
  });

  it("add a high-contrast mode per scheme, which the eye toggles to", () => {
    s().setBrandColors(undefined, { light: true, dark: true, highContrast: true });
    expect(ids(color())).toEqual(["light", "dark", "light-high-contrast", "dark-high-contrast"]);
    expect(contrastPartner(s().modeGroups, { [COLOR_GROUP_ID]: "dark" })?.id).toBe(
      "dark-high-contrast",
    );
    // A brand without it has nothing to toggle to.
    const { group, mode } = s().addBrand();
    s().setBrandColors(mode, { light: true, dark: true, highContrast: false });
    expect(contrastPartner(s().modeGroups, { [group]: mode, [COLOR_GROUP_ID]: "dark" })).toBe(
      undefined,
    );
  });

  it("move the default colour mode to one the default brand still has", () => {
    s().setBrandColors(undefined, { light: false, dark: true, highContrast: false });
    expect(color().default).toBe("dark");
    expect(ids(color())).toEqual(["dark"]);
  });

  it("refuse to leave a brand with neither Light nor Dark", () => {
    const before = s().modeGroups;
    s().setBrandColors(undefined, { light: false, dark: false, highContrast: true });
    expect(s().modeGroups).toEqual(before);
  });

  it("narrow the theme to the default brand's when the other brands go", () => {
    const { group, mode } = s().addBrand();
    s().setBrandColors(undefined, { light: true, dark: false, highContrast: false });
    expect(ids(color())).toEqual(["light", "dark"]);
    s().deleteMode(group, mode);
    expect(ids(color())).toEqual(["light"]);
  });
});

describe("colour media queries", () => {
  it("follow the OS when the theme does, else switch high contrast by prefers-contrast", () => {
    s().setBrandColors(undefined, { light: true, dark: true, highContrast: true });
    const media = (followOs: boolean) =>
      findGroup(withColorMedia(s().modeGroups, followOs), COLOR_GROUP_ID)!.modes.map(
        (m) => m.media ?? null,
      );
    expect(media(false)).toEqual([null, null, "(prefers-contrast: more)", null]);
    expect(media(true)).toEqual([
      null,
      "(prefers-color-scheme: dark)",
      "(prefers-color-scheme: light) and (prefers-contrast: more)",
      "(prefers-color-scheme: dark) and (prefers-contrast: more)",
    ]);
  });

  it("keep the theme readable after every change", () => {
    s().setExportDefaultMode("system");
    s().setBrandColors(undefined, { light: true, dark: true, highContrast: true });
    expect(() => readThemeDocument(buildThemeTokens(s()))).not.toThrow();
  });
});

describe("normalizeModes", () => {
  it("folds a group left with one mode, keeping its colour modes", () => {
    const groups: ModeGroup[] = [
      {
        id: "brand",
        name: "Brand",
        kind: "brand",
        default: "acme",
        modes: [{ id: "acme", name: "Acme", colorModes: ["dark"] }],
      },
      {
        id: COLOR_GROUP_ID,
        name: "Color",
        kind: "color",
        default: "light",
        modes: [
          { id: "light", name: "Light", scheme: "light" },
          { id: "dark", name: "Dark", scheme: "dark" },
        ],
      },
    ];
    expect(normalizeModes(groups)).toEqual([
      { ...groups[1], default: "dark", modes: [groups[1]!.modes[1]] },
    ]);
  });
});
