// Browser bundle for the outfit studio page: exposes the pure generator,
// renderer and profile logic as window.OutfitLib.

export { generateOutfit } from "../../lib/outfit/generator";
export { renderOutfitSvg } from "../../lib/outfit/render-svg";
export { renderOutfitPhoto } from "../../lib/outfit/render-canvas";
export {
  applySignals,
  defaultPreferences,
  describePreferences,
  hasSignals,
  normalizePreferences,
} from "../../lib/outfit/preferences";
export { extractSignals } from "../../lib/outfit/link-analyzer";
export {
  GARMENT_LABEL,
  GARMENTS,
  PATTERN_LABEL,
  STYLE_DEFS,
} from "../../lib/outfit/catalog";
export {
  ARCHETYPE_INFO,
  ARCHETYPES,
  describeLogo,
  generateLogo,
  logoOptions,
  renderLogoSvg,
} from "../../lib/logo/generator";
export {
  applyWish,
  describeWish,
  parseWishText,
  sanitizeWish,
  wishRequest,
} from "../../lib/outfit/wish";
export {
  isUseful,
  logoBias,
  mergeSignals,
  platformOf,
  signalsFromText,
  signalsFromVision,
  studioProfile,
  VISION_PROMPT,
} from "../../lib/outfit/training";
export {
  draftPattern,
  FIT_LABEL,
  FITS_FOR,
  GARMENT_PATTERN_LABEL,
  optionsFromCut,
} from "../../lib/pattern/draft";
export {
  buildSheet,
  fabricEstimate,
  pdfPages,
  sheetToPdf,
  sheetToSvg,
} from "../../lib/pattern/sheet";
export {
  MEASUREMENT_LABEL,
  measurementsFor,
  SIZES,
  withCustom,
} from "../../lib/pattern/sizes";
export { featureLabels, withExtras } from "../../lib/outfit/extras";
export {
  analyzeLook,
  detect,
  trendReport,
  STYLE_LABEL,
} from "../../lib/fashion/analyze";
export {
  CATEGORY_LABEL,
  DIMENSION_LABEL,
  FEATURE_BY_ID,
  ITEM_BY_ID,
} from "../../lib/fashion/taxonomy";
