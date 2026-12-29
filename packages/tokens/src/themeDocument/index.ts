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
  availableColorModes,
  canonicalGroups,
  colorGroup,
  comboKey,
  comboName,
  combinations,
  defaultSelection,
  describeColorDefault,
  everyCombination,
  findGroup,
  findMode,
  implicitV1Groups,
  inverseMode,
  isAvailable,
  resolveSelection,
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
  THEME_DOCUMENT_VERSION,
  ThemeDocumentError,
  builderExtension,
  colorModeForScheme,
  foldedGroups,
  isLegacyConfig,
  isMediaCondition,
  isV1Expressible,
  readBuilderInputs,
  readDocumentModes,
  readThemeDocument,
  selectGroups,
  selectModes,
  v1DefaultMode,
  withColorDefault,
  type DefaultColorMode,
  type DocumentModes,
  type ReadThemeOptions,
} from "./read.js";
export {
  ADVANCED_DEFAULTS,
  ADVANCED_INPUT_KEYS,
  BUILDER_INPUT_KEYS,
  INPUT_CATEGORIES,
  advancedExtension,
  diffInputs,
  effectiveInputs,
  isBuilderInputKey,
  readAdvancedInputs,
  readBaseInputs,
  rebaseModes,
  restrictingGroups,
  staticDeps,
  withRestrictingGroups,
  writeBaseInputs,
  type AdvancedInputKey,
  type BuilderInputKey,
  type BuilderInputs,
  type ColorOverrides,
} from "./inputs.js";
export { nestByDeps, nestingPath, subtreeAt } from "./tree.js";
export {
  defaultHeader,
  themeCssRules,
  themeDocumentToCss,
  themeModelToCss,
  type CssRule,
  type ThemeCssOptions,
} from "./css.js";
export {
  aliasTargets,
  pruneOrphanedPrimitives,
  rewriteAliases,
  serializeGroup,
  withModes,
} from "./write.js";
export { filterDocument, type FilterOptions } from "./filter.js";
export {
  mergeThemeDocuments,
  type MergeInput,
  type MergeOptions,
  type MergeResult,
} from "./merge.js";
export { combinationCount, missingPerCombination, type CombinationGap } from "./coverage.js";
export {
  fontLinkTags,
  fontsModuleSource,
  googleFontsHref,
  normalizeWeights,
  themeFontsFromDocument,
  themeFontsFromRoles,
  type FontRole,
  type ThemeFont,
} from "./fonts.js";
export { modeSwitchSnippet } from "./snippet.js";
export {
  DEFAULT_ICON_SETTINGS,
  ICON_LIBRARIES,
  iconsModuleSource,
  isNeutralIconsModule,
  type ThemeIconLibrary,
  type ThemeIconSettings,
  type ThemeIconStyle,
} from "./icons.js";
