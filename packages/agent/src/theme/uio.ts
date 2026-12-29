/**
 * A real UI Organized theme from a few choices, without opening the Theme Builder.
 *
 * This is the Theme Builder: its own store and its own exporters, bundled at build
 * time (see `alias` in tsup.config.ts). So the bundle written here is the one the
 * Export tab would download for the same settings, contrast fixes included, and it
 * can't fall behind.
 */
import { buildFontsModule, buildIconsModule, buildReadme, buildThemeCss, buildThemeJson, useBuilderStore } from "#theme-builder";

export interface UioThemeInput {
  name: string;
  brand: string;
  neutral?: string | undefined;
  /** `Family` or `Family:400,500,600,700`. */
  heading?: string | undefined;
  body?: string | undefined;
  type?: [number, number] | undefined;
  radius?: number | undefined;
  space?: number | undefined;
  mode: "light" | "dark" | "system";
  icons?: "lucide" | "tabler" | "heroicons" | undefined;
}

const ROLES = ["default", "emphasis", "strong", "heavy"];

/** The four weights a theme names, from however many the typeface has. */
function font(spec: string): [string, Record<string, number>, number[]] {
  const [family, list] = spec.split(":");
  const weights = list ? list.split(",").map(Number).filter((n) => n >= 100 && n <= 900).sort((a, b) => a - b) : [500, 600, 700, 800];
  if (!weights.length) throw new Error(`"${spec}" names no weights. Write it as "Family:400,500,600,700".`);
  const at = (i: number): number => weights[Math.round((i * (weights.length - 1)) / 3)]!;
  return [family!.trim(), Object.fromEntries(ROLES.map((r, i) => [r, at(i)])), weights];
}

export function buildUioTheme(input: UioThemeInput): Record<string, string> {
  const set = useBuilderStore.getState();
  set.setThemeName(input.name);
  set.setBrandColor(input.brand);
  if (input.neutral) set.setNeutralColor(input.neutral);
  if (input.heading ?? input.body) set.setHeadingFont(...font((input.heading ?? input.body)!));
  if (input.body) set.setBodyFont(...font(input.body));
  if (input.type) set.setTypeScale(...input.type);
  if (input.radius !== undefined) set.setRadiusBase(input.radius);
  if (input.space !== undefined) set.setSpacingBase(input.space);
  if (input.icons) set.setIcons({ library: input.icons });
  set.setExportDefaultMode(input.mode);
  const state = useBuilderStore.getState();
  return {
    "theme.json": buildThemeJson(state),
    "theme.css": buildThemeCss(state),
    "fonts.ts": buildFontsModule(state),
    "icons.ts": buildIconsModule(state),
    "README.md": buildReadme(state),
  };
}
