/**
 * Theme Builder `theme.json` → the theme stylesheet.
 *
 * Copies the DTCG token tree straight onto the contract's CSS custom
 * properties. It deliberately does NOT re-derive the theme from the builder's
 * parametric inputs in `$extensions` (brand family, radius base, …): that is
 * what the builder does on load, and it throws away every per-variable edit a
 * designer made in Figma. Reading the token values is what keeps those edits.
 *
 * The reading and the writing both live in `@ui-organized/tokens/theme-document`,
 * which the Theme Builder's own export calls too, so this stylesheet is the
 * builder's `theme.css` for the same theme, block for block. A parity test in
 * apps/marketing holds the two together anyway.
 *
 * Pure and Node-safe: no file system, no Vite. The plugin does the I/O and the
 * token-contract check.
 */

import {
  THEME_BUILDER_URL,
  ThemeDocumentError,
  defaultHeader,
  describeColorDefault,
  isLegacyConfig,
  readThemeDocument,
  themeModelToCss,
  type ThemeModel,
} from "@ui-organized/tokens/theme-document";

export type ThemeMode = "light" | "dark" | "system";

export interface ThemeJsonToCssOptions {
  /**
   * Which mode lands on bare `:root`. Defaults to the theme's own
   * `$extensions["com.ui-organized.theme-builder"].exportDefaultMode` (the
   * builder's Default mode control), else `"light"`.
   */
  defaultMode?: ThemeMode;
  /** The default mode of each group, by id, for a theme with mode groups. */
  defaults?: Record<string, string>;
}

/** The mode blocks plus everything mode-independent, as `--name → value` maps. */
export interface ThemeVars {
  name: string;
  defaultMode: ThemeMode;
  light: Record<string, string>;
  dark: Record<string, string>;
  /** Typography, spacing, radius, component aliases and the layout constants. */
  shared: Record<string, string>;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Read a theme.json into its modes. Throws one error listing every problem it
 * found, with react-vite's own word for a 2.x config.
 */
export function themeJsonToModel(input: unknown, options: ThemeJsonToCssOptions = {}): ThemeModel {
  if (isObject(input) && isLegacyConfig(input)) {
    throw new Error(
      "This is a legacy theme config (it has `metadata` and `color.modes`), the format " +
        "@ui-organized/react-vite 2.x read. Version 3 builds from the theme.json the Theme " +
        `Builder exports. Recreate the theme at ${THEME_BUILDER_URL}, export it, and point ` +
        "the plugin's `config` at the theme.json in the zip.",
    );
  }
  try {
    return readThemeDocument(input, {
      defaultMode: options.defaultMode,
      defaults: options.defaults,
    });
  } catch (err) {
    // Plain errors, as before: callers match on the message, not the class.
    if (err instanceof ThemeDocumentError) throw new Error(err.message);
    throw err;
  }
}

/** The stylesheet, under react-vite's header. */
export function themeModelCss(model: ThemeModel): string {
  return themeModelToCss(model, {
    header: defaultHeader(model, "theme.json by @ui-organized/react-vite"),
  });
}

/**
 * A Light/Dark theme's two colour maps and its shared tokens. Kept for tests
 * and callers that predate modes; `themeJsonToModel` reads any theme, and this
 * throws for one that isn't Light/Dark.
 *
 * @deprecated Use `themeJsonToModel` and `varsForSelection`.
 */
export function themeJsonToVars(input: unknown, options: ThemeJsonToCssOptions = {}): ThemeVars {
  const model = themeJsonToModel(input, options);
  if (model.version !== 1) {
    throw new Error(
      "themeJsonToVars reads Light/Dark themes only; this theme has mode groups. Use themeJsonToModel.",
    );
  }
  const { color, ...rest } = model.vars;
  const shared: Record<string, string> = {};
  for (const vars of Object.values(rest)) Object.assign(shared, vars[""]);
  return {
    name: model.name,
    defaultMode: describeColorDefault(model.groups) as ThemeMode,
    light: color.light ?? {},
    dark: color.dark ?? {},
    shared,
  };
}

/**
 * Build the theme stylesheet from a Theme Builder `theme.json` (parsed): a
 * Light/Dark theme, or one with mode groups (brands, densities, high
 * contrast).
 *
 * Throws on a legacy react-vite 2.x config, a Light/Dark document without
 * both colour modes, mode groups that don't validate, or tokens whose values
 * can't be written as CSS (an unresolvable `{reference}`, an unsupported value
 * shape). It does not check the result
 * against the token contract; the plugin does, with the contract of the
 * library you have installed.
 */
export function themeJsonToCss(doc: unknown, options: ThemeJsonToCssOptions = {}): string {
  return themeModelCss(themeJsonToModel(doc, options));
}
