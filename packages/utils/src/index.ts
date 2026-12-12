export {
  generateColorRamp,
  parseToOklch,
  oklchColorToHex,
  oklchToHex,
  oklchToString,
  oklchInGamut,
  maxChromaFor,
  formatOklchColor,
  type ColorSwatch,
  type ColorRamp,
  type OklchColor,
} from "./colorGeneration.js";

export {
  generateNeutralRamp,
  getNeutralRamp,
  rampHue,
  NEUTRAL_TINT_STRENGTHS,
  DEFAULT_NEUTRAL_TINT,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  MAX_LIGHTNESS_GIVE,
  type NeutralRampOptions,
} from "./neutralGeneration.js";

export {
  neutralPresets,
  getNeutralPreset,
  NEUTRAL_PRESET_NAMES,
  type NeutralPresetName,
  type NeutralPresetLibrary,
} from "./neutralPresets.js";

export {
  coreColors,
  getAuthoredFamily,
  CORE_FAMILY_NAMES,
  NEUTRAL_FAMILY_NAMES,
  BRAND_FAMILY_NAMES,
  CORE_STEPS,
  type CoreFamilyName,
} from "./coreColors.js";

export { getCoreFamily } from "./families.js";

export {
  apcaContrast,
  apcaLuminance,
  contrastRatio,
  relativeLuminance,
  textContrast,
  TEXT_CONTRAST_HIGH,
  TEXT_CONTRAST_MIN,
  type ContrastStandard,
} from "./contrast.js";

export { semanticColorMap, type SemanticRefMap } from "./semanticColorMap.js";

export {
  resolveSemanticColors,
  resolveSemanticRefs,
  pickPrimaryLabel,
  type PrimaryLabel,
  type ResolveOptions,
  type SemanticRef,
} from "./semanticResolve.js";

export { CONTRAST_PAIRS, SURFACE_BEDS, type ContrastPair } from "./semanticContrastPairs.js";

export { CHART_BRAND_TOKENS } from "./chartPalette.js";

export {
  calculateTypeScale,
  getCanonicalTypeScale,
  roundTypeSize,
  calculateLineHeights,
  TYPE_SCALE_STEPS_DESKTOP,
  TYPE_SCALE_STEPS_MOBILE,
  TYPE_SCALE_STEP_NAMES,
  LINE_HEIGHT_MULTIPLIERS,
  type TypeScaleStepName,
} from "./typeScale.js";

export { generateSpacingScale, SPACING_SCALE, SPACING_MULTIPLIERS } from "./spacing.js";

export {
  generateModes,
  type ResolvedPrimitives,
  type SemanticMode,
  type GeneratedModes,
} from "./modeGeneration.js";

export {
  resolveWeights,
  resolveAssignedWeights,
  WEIGHT_ROLES,
  type WeightRole,
} from "./weightFallback.js";

export {
  adjustStrokeWidth,
  shouldAdjustStroke,
  ICON_REFERENCE_SIZE,
  ICON_DEFAULT_STROKE,
} from "./iconStroke.js";
