import {
  COLOR_GROUP_ID,
  canonicalGroups,
  findMode,
  type ModeGroup,
  type Selection,
} from "@ui-organized/tokens/theme-document";
import { brandColorModes, brandGroup, standardColorMode } from "./colorModes";
import type { EditScope } from "./themeState";

/** What the theme itself is called where a brand's name would go. */
export const BASE_NAME = "Default";

/** One colour mode of one brand in the header's Color menu. */
export interface ColorOption {
  /** Stable key, for a menu value. */
  value: string;
  label: string;
  /** The brand and colour mode it shows. */
  selection: Selection;
}

/** A brand's colour modes, under its name. */
export interface ColorMenuGroup {
  /** The brand's id; empty for a theme without brands. Names can repeat. */
  id: string;
  label: string;
  options: ColorOption[];
}

function pick(group: ModeGroup, selection: Selection) {
  return findMode(group, selection[group.id] ?? group.default);
}

/** A brand's name, or the theme's for a theme without brands. */
export function brandName(groups: readonly ModeGroup[], selection: Selection): string {
  const brands = brandGroup(groups);
  return (brands && pick(brands, selection)?.name.trim()) || BASE_NAME;
}

const key = (brand: string | undefined, color: string) => `${brand ?? ""}|${color}`;

/**
 * The header's Color menu: each brand's standard-contrast colour modes under
 * its name. High contrast is the eye toggle's, so it isn't listed.
 */
export function colorMenu(groups: readonly ModeGroup[]): ColorMenuGroup[] {
  const brands = brandGroup(groups);
  return (brands ? brands.modes : [undefined]).map((brand) => {
    const base: Selection = brands && brand ? { [brands.id]: brand.id } : {};
    return {
      id: brand?.id ?? "",
      label: brand?.name.trim() || BASE_NAME,
      options: brandColorModes(groups, brand?.id)
        .filter((m) => (m.contrast ?? "standard") === "standard")
        .map((m) => ({
          value: key(brand?.id, m.id),
          label: m.name,
          selection: { ...base, [COLOR_GROUP_ID]: m.id },
        })),
    };
  });
}

/** The Color menu's value for what the preview shows, high contrast or not. */
export function colorMenuValue(groups: readonly ModeGroup[], selection: Selection): string {
  const brands = brandGroup(groups);
  const brand = brands && pick(brands, selection)?.id;
  return key(brand, standardColorMode(groups, selection)?.id ?? "");
}

/** "Default Light", "Brand 1 Dark": the Color menu's trigger. */
export function colorMenuLabel(groups: readonly ModeGroup[], selection: Selection): string {
  const mode = standardColorMode(groups, selection);
  return [brandName(groups, selection), mode?.name.trim()].filter(Boolean).join(" ");
}

/**
 * What the panels edit once a theme is picked: its first mode outside the
 * colour group that isn't its group's default, so Brand 1 in Dark edits Brand
 * 1. Colour modes are drawn from the same settings, so picking Dark only
 * changes the preview.
 */
export function editScopeFor(groups: readonly ModeGroup[], selection: Selection): EditScope | null {
  for (const group of canonicalGroups(groups)) {
    if (group.id === COLOR_GROUP_ID) continue;
    const mode = pick(group, selection);
    if (mode && mode.id !== group.default) return { group: group.id, mode: mode.id };
  }
  return null;
}
