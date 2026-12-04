/**
 * `@ui-organized/tokens/theme-document`: read a Theme Builder `theme.json`, with
 * any number of modes, and write its stylesheet.
 *
 * Shared by the Theme Builder, `@ui-organized/react-vite`, the `uiorg` CLI and
 * the Figma plugin, so every route from a theme.json to CSS is the same code.
 * Pure and DOM-free.
 */

export {
  BUILDER_EXTENSION,
  COLOR_GROUP_ID,
  TOKEN_CATEGORIES,
  attributeFor,
  colorGroup,
  comboKey,
  comboName,
  combinations,
  defaultSelection,
  describeColorDefault,
  findGroup,
  findMode,
  implicitV1Groups,
  inverseMode,
  varsForSelection,
  type ColorScheme,
  type ContrastLevel,
  type Mode,
  type ModeFilter,
  type ModeGroup,
  type ModeGroupKind,
  type Selection,
  type ThemeModel,
  type TokenCategory,
  type VarMap,
} from "./model.js";
export {
  THEME_BUILDER_URL,
  ThemeDocumentError,
  builderExtension,
  isLegacyConfig,
  readThemeDocument,
  type DefaultColorMode,
  type ReadThemeOptions,
} from "./read.js";
export {
  defaultHeader,
  themeCssRules,
  themeDocumentToCss,
  themeModelToCss,
  type CssRule,
  type ThemeCssOptions,
} from "./css.js";
