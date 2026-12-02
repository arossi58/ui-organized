import { afterEach, describe, expect, it } from "vitest";
import { CORE_STEPS } from "@ui-organized/utils";
import { useBuilderStore } from "../../theme-builder/state/themeState";
import { buildThemeTokens } from "../../theme-builder/utils/buildConfig";
import type { SavedTheme } from "../../theme-builder/utils/savedThemes";
import {
  THEME_GROUPS,
  paletteFromTheme,
  resetStopsFromTheme,
  reviveCollection,
  syncThemeCollections,
  themeRamps,
  type Collection,
  type PaletteSnapshot,
} from "./themeCollections";

const initial = useBuilderStore.getState();
afterEach(() => useBuilderStore.setState(initial, true));

/** A real saved theme, built the way the Theme Builder's Save button builds it. */
function saved(id: string, savedAt: number, edit?: () => void, name = id): SavedTheme {
  useBuilderStore.setState(initial, true);
  edit?.();
  return { id, name, savedAt, theme: buildThemeTokens(useBuilderStore.getState()) };
}

const customBrand = () => {
  useBuilderStore.getState().setBrandColor("#7c3aed");
  useBuilderStore.getState().setNeutralColor("#2f6f4f");
};

const stopsOf = (theme: SavedTheme, group: string): string[] =>
  CORE_STEPS.map((step) => (theme.theme as any).primitive.color[group][step].$value);

const uiOrganized: Collection = { id: 1, name: "UI Organized", palette: null };

/** Sync a fresh start (one plain collection) against `themes`. */
const firstSync = (themes: SavedTheme[]) =>
  syncThemeCollections([uiOrganized], themes, { dismissedThemes: {}, nextId: 2 });

const linkedPalette = (collections: Collection[], themeId: string): PaletteSnapshot =>
  collections.find((c) => c.themeId === themeId)!.palette!;

describe("paletteFromTheme", () => {
  it("holds brand, neutral and the status families, each as the theme's own 24-step ramp", () => {
    for (const theme of [saved("default", 1), saved("custom", 1, customBrand)]) {
      const palette = paletteFromTheme(theme)!;
      expect(palette.baseColors.map((c) => c.themeGroup)).toEqual([...THEME_GROUPS]);
      expect(palette.baseColors.map((c) => c.name)).toEqual([
        "Brand", "Neutral", "Crimson", "Lima", "Cerulean", "Caribbean", "Candlelight", "Cerise",
      ]);
      for (const color of palette.baseColors) {
        const stops = stopsOf(theme, color.themeGroup!);
        expect(color.customStops, `${theme.id} ${color.name}`).toEqual(stops);
        expect(color.color).toBe(stops[11]);
      }
      expect(palette).toMatchObject({ numStops: 24, mainStopIndex: 11, namingSystem: "custom", customIncrement: 100 });
      expect(palette.nextId).toBe(THEME_GROUPS.length + 1);
    }
  });

  it("follows the builder's brand and neutral, not a fixed family", () => {
    const a = paletteFromTheme(saved("default", 1))!;
    const b = paletteFromTheme(saved("custom", 1, customBrand))!;
    expect(b.baseColors[0]!.customStops).not.toEqual(a.baseColors[0]!.customStops);
    expect(b.baseColors[1]!.customStops).not.toEqual(a.baseColors[1]!.customStops);
    // The status families are fixed, so they match across themes.
    expect(b.baseColors[2]!.customStops).toEqual(a.baseColors[2]!.customStops);
  });

  it("skips unusable groups, and yields nothing for a theme with none", () => {
    const theme = saved("partial", 1).theme as any;
    delete theme.primitive.color.lima;
    theme.primitive.color.cerise["1200"].$value = "not a colour";
    const ramps = themeRamps(theme).map((r) => r.group);
    expect(ramps).not.toContain("lima");
    expect(ramps).not.toContain("cerise");
    expect(ramps).toContain("brand");

    expect(paletteFromTheme({ theme: {} })).toBeNull();
    expect(paletteFromTheme({ theme: null })).toBeNull();
    expect(paletteFromTheme({ theme: { primitive: { color: "nope" } } })).toBeNull();
  });
});

describe("syncThemeCollections", () => {
  it("adds a linked collection for each saved theme, after the existing ones", () => {
    const result = firstSync([saved("b", 2), saved("a", 1)]);
    expect(result.changed).toBe(true);
    expect(result.collections.map((c) => [c.id, c.name, c.themeId])).toEqual([
      [1, "UI Organized", undefined],
      [2, "b", "b"],
      [3, "a", "a"],
    ]);
    expect(result.nextId).toBe(4);
    expect(result.collections[1]!.themeSavedAt).toBe(2);
  });

  it("is a no-op, returning the same objects, once in step", () => {
    const themes = [saved("a", 1)];
    const first = firstSync(themes);
    const again = syncThemeCollections(first.collections, themes, {
      dismissedThemes: first.dismissedThemes,
      nextId: first.nextId,
    });
    expect(again.changed).toBe(false);
    expect(again.collections).toBe(first.collections);
    expect(again.dismissedThemes).toBe(first.dismissedThemes);
  });

  it("never reuses an id already taken, whatever nextId says", () => {
    const result = syncThemeCollections(
      [uiOrganized, { id: 7, name: "Mine", palette: null }],
      [saved("a", 1)],
      { nextId: 2 },
    );
    expect(result.collections.at(-1)!.id).toBe(8);
  });

  it("refreshes untouched colours when the theme is saved again, and keeps the user's changes", () => {
    const v1 = saved("a", 1);
    const first = firstSync([v1]);
    const palette = linkedPalette(first.collections, "a");

    // The user edits Brand (editing drops customStops), renames Neutral, and
    // adds a colour of their own.
    const edited: PaletteSnapshot = {
      ...palette,
      baseColors: [
        { ...palette.baseColors[0]!, color: "#123456", customStops: undefined },
        { ...palette.baseColors[1]!, name: "Ground" },
        ...palette.baseColors.slice(2),
        { id: 99, name: "Mine", color: "#abcdef" },
      ],
    };
    const collections = first.collections.map((c) => (c.themeId === "a" ? { ...c, palette: edited } : c));

    const v2 = saved("a", 2, customBrand);
    const result = syncThemeCollections(collections, [v2], { nextId: first.nextId });
    const next = linkedPalette(result.collections, "a");

    expect(result.changed).toBe(true);
    expect(result.collections.find((c) => c.themeId === "a")!.themeSavedAt).toBe(2);
    // Edited Brand is left alone.
    expect(next.baseColors[0]).toEqual(edited.baseColors[0]);
    // Renamed but untouched Neutral takes the new stops and keeps its name.
    expect(next.baseColors[1]!.name).toBe("Ground");
    expect(next.baseColors[1]!.customStops).toEqual(stopsOf(v2, "neutral"));
    expect(next.baseColors[1]!.customStops).not.toEqual(stopsOf(v1, "neutral"));
    // The user's own colour stays.
    expect(next.baseColors.find((c) => c.id === 99)).toEqual({ id: 99, name: "Mine", color: "#abcdef" });
    // No group is duplicated.
    expect(next.baseColors.filter((c) => c.themeGroup === "brand")).toHaveLength(1);
  });

  it("keeps a re-saved theme's palette object when none of its colours changed", () => {
    const first = firstSync([saved("a", 1)]);
    const result = syncThemeCollections(first.collections, [saved("a", 2)], { nextId: first.nextId });
    expect(result.changed).toBe(true);
    expect(linkedPalette(result.collections, "a")).toBe(linkedPalette(first.collections, "a"));
  });

  it("follows a re-save that changes the name's casing", () => {
    const first = firstSync([saved("a", 1, undefined, "Ocean")]);
    const result = syncThemeCollections(first.collections, [saved("a", 2, undefined, "ocean")], {
      nextId: first.nextId,
    });
    expect(result.collections.find((c) => c.themeId === "a")!.name).toBe("ocean");
  });

  it("removes an unedited collection when its theme is deleted", () => {
    const first = firstSync([saved("a", 1)]);
    const result = syncThemeCollections(first.collections, [], { nextId: first.nextId });
    expect(result.collections.map((c) => c.name)).toEqual(["UI Organized"]);
  });

  it("keeps an edited collection, unlinked, when its theme is deleted", () => {
    const first = firstSync([saved("a", 1)]);
    const collections = first.collections.map((c) =>
      c.themeId === "a"
        ? {
            ...c,
            palette: {
              ...c.palette!,
              baseColors: [{ ...c.palette!.baseColors[0]!, customStops: undefined }, ...c.palette!.baseColors.slice(1)],
            },
          }
        : c,
    );
    const result = syncThemeCollections(collections, [], { nextId: first.nextId });
    const kept = result.collections.find((c) => c.name === "a")!;
    expect(kept).toBeDefined();
    expect(kept.themeId).toBeUndefined();
    expect(kept.themeSavedAt).toBeUndefined();
  });

  it("never removes the last collection", () => {
    const only: Collection = { id: 1, name: "a", palette: paletteFromTheme(saved("a", 1)), themeId: "a", themeSavedAt: 1 };
    const result = syncThemeCollections([only], [], { nextId: 2 });
    expect(result.collections).toHaveLength(1);
    expect(result.collections[0]!.themeId).toBeUndefined();
  });

  it("keeps a hidden theme hidden until it is saved again", () => {
    const v1 = saved("a", 1);
    const hidden = syncThemeCollections([uiOrganized], [v1], { dismissedThemes: { a: 1 }, nextId: 2 });
    expect(hidden.changed).toBe(false);
    expect(hidden.collections.some((c) => c.themeId === "a")).toBe(false);

    const resaved = syncThemeCollections([uiOrganized], [saved("a", 2)], { dismissedThemes: { a: 1 }, nextId: 2 });
    expect(resaved.dismissedThemes).toEqual({});
    expect(resaved.collections.some((c) => c.themeId === "a")).toBe(true);
  });

  it("forgets a hidden theme once it is deleted", () => {
    const result = syncThemeCollections([uiOrganized], [], { dismissedThemes: { a: 1 }, nextId: 2 });
    expect(result.changed).toBe(true);
    expect(result.dismissedThemes).toEqual({});
  });
});

describe("resetStopsFromTheme", () => {
  it("returns the theme's current ramp for the colour's group", () => {
    const theme = saved("a", 1, customBrand);
    expect(resetStopsFromTheme({ id: 1, name: "Brand", color: "#000000", themeGroup: "brand" }, theme)).toEqual(
      stopsOf(theme, "brand"),
    );
    expect(resetStopsFromTheme({ id: 1, name: "Mine", color: "#000000" }, theme)).toBeNull();
    expect(resetStopsFromTheme({ id: 1, name: "Brand", color: "#000000", themeGroup: "brand" }, undefined)).toBeNull();
  });
});

describe("reviveCollection", () => {
  // A theme colour can share an id and name with a UI Organized one (id 1 is
  // Grey there). Refreshing it to the design system's ramp would overwrite the
  // theme's.
  const stale = Array.from({ length: 24 }, () => "#000000");
  const greyLike = { id: 1, name: "Grey", color: "#000000", customStops: stale };

  it("refreshes untouched UI Organized colours", () => {
    const revived = reviveCollection({ id: 1, name: "UI Organized", palette: { baseColors: [greyLike] } })!;
    expect(revived.palette!.baseColors[0]!.customStops).not.toEqual(stale);
  });

  it("leaves theme and preset collections exactly as stored", () => {
    for (const link of [{ themeId: "a", themeSavedAt: 1 }, { presetId: "tailwind" }]) {
      const revived = reviveCollection({ id: 2, name: "X", palette: { baseColors: [greyLike] }, ...link })!;
      expect(revived.palette!.baseColors[0]!.customStops).toEqual(stale);
      expect(revived).toMatchObject(link);
    }
  });

  it("drops unusable entries", () => {
    expect(reviveCollection(null)).toBeNull();
    expect(reviveCollection({ id: 1, name: "No palette" })).toBeNull();
    expect(reviveCollection({ name: "No id", palette: { baseColors: [] } })).toBeNull();
  });
});
