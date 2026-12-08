/**
 * Contrast math, WCAG 2.x and APCA, shared by the semantic resolver (which picks
 * steps by contrast target), the theme builder's shade picker and the contrast
 * regression tests.
 */

/** WCAG 2.x relative luminance of a 6-digit `#rrggbb` hex. */
export function relativeLuminance(hex: string): number {
  const h = hex.replace("#", "");
  const channel = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

/** WCAG 2.x contrast ratio between two `#rrggbb` hexes (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// ─── APCA ───────────────────────────────────────────────────────────────────────

/**
 * APCA-W3 0.0.98G-4g constants, as published in the `apca-w3` reference
 * implementation. APCA is polarity-aware: dark text on a light background
 * ("normal") and light text on a dark one ("reverse") use different exponents,
 * so unlike the WCAG ratio it matters which color is the text.
 */
const APCA = {
  mainTRC: 2.4,
  sRco: 0.2126729,
  sGco: 0.7151522,
  sBco: 0.072175,
  normBG: 0.56,
  normTXT: 0.57,
  revTXT: 0.62,
  revBG: 0.65,
  blkThrs: 0.022,
  blkClmp: 1.414,
  scale: 1.14,
  loOffset: 0.027,
  deltaYmin: 0.0005,
  loClip: 0.1,
} as const;

/**
 * APCA screen luminance of a 6-digit `#rrggbb` hex. Not the WCAG relative
 * luminance: APCA linearizes with a plain 2.4 power curve, no linear toe.
 */
export function apcaLuminance(hex: string): number {
  const h = hex.replace("#", "");
  const channel = (i: number) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, APCA.mainTRC);
  return APCA.sRco * channel(0) + APCA.sGco * channel(2) + APCA.sBco * channel(4);
}

/**
 * APCA lightness contrast (Lc) of `text` on `background`, both `#rrggbb`.
 * Signed: positive for dark text on a light background, negative for light
 * text on a dark one. Roughly −108 to +106; near-equal colors read 0.
 */
export function apcaContrast(text: string, background: string): number {
  const clampBlack = (y: number) =>
    y > APCA.blkThrs ? y : y + Math.pow(APCA.blkThrs - y, APCA.blkClmp);
  const txtY = clampBlack(apcaLuminance(text));
  const bgY = clampBlack(apcaLuminance(background));
  if (Math.abs(bgY - txtY) < APCA.deltaYmin) return 0;

  if (bgY > txtY) {
    const sapc = (Math.pow(bgY, APCA.normBG) - Math.pow(txtY, APCA.normTXT)) * APCA.scale;
    return sapc < APCA.loClip ? 0 : (sapc - APCA.loOffset) * 100;
  }
  const sapc = (Math.pow(bgY, APCA.revBG) - Math.pow(txtY, APCA.revTXT)) * APCA.scale;
  return sapc > -APCA.loClip ? 0 : (sapc + APCA.loOffset) * 100;
}

// ─── Standard-neutral checks ────────────────────────────────────────────────────

/** Which contrast model judges text: the WCAG 2.x ratio, or APCA's Lc. */
export type ContrastStandard = "wcag" | "apca";

/**
 * The floor readable text must clear, per standard: WCAG AA's 4.5:1, and
 * Lc 60, which APCA's author gives as its rough counterpart for content text
 * such as button labels and links.
 */
export const TEXT_CONTRAST_MIN: Record<ContrastStandard, number> = { wcag: 4.5, apca: 60 };

/**
 * The stricter floor a high-contrast mode holds text to, per standard: WCAG
 * AAA's 7:1, and Lc 75, which APCA's author gives for body text and pairs with
 * 7:1.
 */
export const TEXT_CONTRAST_HIGH: Record<ContrastStandard, number> = { wcag: 7, apca: 75 };

/**
 * How well `text` reads on `background` under `standard`, as one number where
 * higher is better: the WCAG ratio, or the magnitude of APCA's signed Lc.
 * Compare it with `TEXT_CONTRAST_MIN[standard]`.
 */
export function textContrast(text: string, background: string, standard: ContrastStandard): number {
  return standard === "apca"
    ? Math.abs(apcaContrast(text, background))
    : contrastRatio(text, background);
}
