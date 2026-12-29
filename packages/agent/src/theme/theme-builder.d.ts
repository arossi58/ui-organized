declare module "#theme-builder" {
  interface Store {
    setThemeName(name: string): void;
    setBrandColor(hex: string): void;
    setNeutralColor(hex: string): void;
    setHeadingFont(family: string, weights: Record<string, number>, available?: number[]): void;
    setBodyFont(family: string, weights: Record<string, number>, available?: number[]): void;
    setTypeScale(base: number, ratio: number): void;
    setRadiusBase(base: number): void;
    setSpacingBase(base: number): void;
    setIcons(config: { library: "lucide" | "tabler" | "heroicons" }): void;
    setExportDefaultMode(mode: "light" | "dark" | "system"): void;
  }
  export const useBuilderStore: { getState(): Store };
  export function buildThemeJson(state: Store): string;
  export function buildThemeCss(state: Store): string;
  export function buildFontsModule(state: Store): string;
  export function buildIconsModule(state: Store): string;
  export function buildReadme(state: Store): string;
}
