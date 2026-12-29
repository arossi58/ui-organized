import type { ThemeInputs } from "./deriveTheme";

/**
 * The pre-made themes. Each is a handful of the builder's own inputs, and
 * whatever it leaves out is the default, so a preset is a starting point like
 * any other: every control works on it, and it exports like any theme.
 */
export interface ThemePreset {
  id: string;
  name: string;
  /** One line under the name in the gallery. */
  description: string;
  inputs: Partial<ThemeInputs>;
}

const weights = (def: number, emphasis: number, strong: number, heavy: number) => ({
  default: def,
  emphasis,
  strong,
  heavy,
});

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: "default",
    name: "Default",
    description: "The look the library ships with",
    inputs: {},
  },
  {
    id: "soft",
    name: "Soft",
    description: "Pill controls and diffuse shadows",
    inputs: {
      brandFamily: "purple",
      neutralFamily: "mythical",
      headingFamily: "Nunito",
      headingWeights: weights(400, 600, 700, 800),
      headingFontAvailable: [200, 300, 400, 600, 700, 800, 900],
      bodyFamily: "Nunito",
      bodyWeights: weights(400, 600, 700, 800),
      bodyFontAvailable: [200, 300, 400, 600, 700, 800, 900],
      radiusBase: 6,
      controlShape: "pill",
      shadowY: 8,
      shadowBlur: 28,
      colorOverrides: {
        light: { "--color-shadow": "rgba(40, 20, 80, 0.16)" },
        dark: { "--color-shadow": "rgba(0, 0, 0, 0.4)" },
      },
    },
  },
  {
    id: "sharp",
    name: "Sharp",
    description: "Square corners and tight shadows",
    inputs: {
      brandFamily: "lapis",
      neutralFamily: "flint",
      headingFamily: "IBM Plex Sans",
      headingWeights: weights(400, 500, 600, 700),
      headingFontAvailable: [100, 200, 300, 400, 500, 600, 700],
      bodyFamily: "IBM Plex Sans",
      bodyWeights: weights(400, 500, 600, 700),
      bodyFontAvailable: [100, 200, 300, 400, 500, 600, 700],
      radiusBase: 0,
      controlShape: "square",
      shadowY: 2,
      shadowBlur: 6,
    },
  },
  {
    id: "brutalist",
    name: "Brutalist",
    description: "Heavy borders and hard offset shadows",
    inputs: {
      brandFamily: "candlelight",
      headingFamily: "Space Grotesk",
      headingWeights: weights(500, 600, 700, 700),
      headingFontAvailable: [300, 400, 500, 600, 700],
      bodyFamily: "Space Grotesk",
      bodyWeights: weights(400, 500, 600, 700),
      bodyFontAvailable: [300, 400, 500, 600, 700],
      radiusBase: 0,
      controlShape: "square",
      borderWidth: 2,
      shadowX: 4,
      shadowY: 4,
      shadowBlur: 0,
      colorOverrides: {
        // Brighter than the shades the picker offers, under a black label.
        light: {
          "--color-interactive-primary-default": "brand.1300",
          "--color-interactive-primary-hover": "brand.1400",
          "--color-interactive-primary-active": "brand.1500",
          "--color-interactive-primary-selected": "brand.1300",
          "--color-border-primary": "grey.2400",
          "--color-border-secondary": "grey.2400",
          "--color-border-data-entry": "grey.2400",
          "--color-shadow": "#000000",
        },
        dark: {
          "--color-interactive-primary-default": "brand.1300",
          "--color-interactive-primary-hover": "brand.1400",
          "--color-interactive-primary-active": "brand.1500",
          "--color-interactive-primary-selected": "brand.1300",
          "--color-border-primary": "grey.300",
          "--color-border-secondary": "grey.300",
          "--color-border-data-entry": "grey.300",
          "--color-shadow": "#ffffff",
        },
      },
    },
  },
  {
    id: "compact",
    name: "Compact",
    description: "Shorter controls for dense screens",
    inputs: {
      brandFamily: "cerulean",
      neutralFamily: "waterloo",
      radiusBase: 3,
      controlSize: "compact",
      shadowY: 3,
      shadowBlur: 8,
    },
  },
  {
    id: "ink",
    name: "Ink",
    description: "Black and white with serif headings",
    inputs: {
      brandMode: "custom",
      brandHex: "#6b6b6b",
      headingFamily: "Lora",
      headingWeights: weights(400, 500, 600, 700),
      headingFontAvailable: [400, 500, 600, 700],
      radiusBase: 2,
      shadowY: 2,
      shadowBlur: 12,
      colorOverrides: {
        light: {
          "--color-interactive-primary-default": "grey.2300",
          "--color-interactive-primary-hover": "grey.2000",
          "--color-interactive-primary-active": "grey.1800",
          "--color-interactive-primary-selected": "grey.2300",
          "--color-interactive-tertiary-default": "grey.2300",
          "--color-shadow": "rgba(0, 0, 0, 0.14)",
        },
        dark: {
          "--color-interactive-primary-default": "grey.100",
          "--color-interactive-primary-hover": "grey.400",
          "--color-interactive-primary-active": "grey.600",
          "--color-interactive-primary-selected": "grey.100",
          "--color-interactive-tertiary-default": "grey.100",
        },
      },
    },
  },
];
