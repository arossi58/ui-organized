/**
 * Accessible primary-shade logic for the brand ramp — the single source of truth
 * shared by the color store (auto-selecting a shade when the brand changes) and
 * the Color panel's shade picker (which only renders these shades).
 *
 * A shade is judged by the label it will actually get. The resolver
 * (`pickPrimaryLabel` in @ui-organized/utils) puts near-white text on a fill
 * when that clears the standard's text floor and near-black text when it
 * doesn't, so light brands like candlelight keep their true 1400 with a dark
 * label instead of being forced down to a muddy 1800 under white text.
 *
 * Every check takes the contrast standard, WCAG 2.x (4.5:1) or APCA (Lc 60).
 * The two disagree on mid-tones: APCA puts white on fills WCAG gives a dark
 * label, and rejects some mid-tones under both labels, so the offered band
 * differs by standard and the resolver must be told the same one.
 */

import {
  CORE_STEPS,
  getCoreFamily,
  pickPrimaryLabel,
  TEXT_CONTRAST_MIN,
  type ColorRamp,
  type ContrastStandard,
  type PrimaryLabel,
} from "@ui-organized/utils";

/**
 * Upper bound on label contrast, as a WCAG ratio under either standard. A fill
 * that reads above this with its label is effectively black (under a white
 * label) or effectively white (under a black one) and stops reading as a brand
 * color. That is a judgement about the fill, not about readability, so it stays
 * in one unit. 12 keeps a healthy band and never drops the curated default 1400.
 */
export const PRIMARY_MAX_CONTRAST = 12;

/**
 * Lightest step offered as a primary. Steps 100–900 are the ramp's tints, used
 * for subtle backgrounds; a pale fill with a dark label passes contrast but no
 * longer reads as the primary action. 1000 is the lightest the picker offered
 * before labels could flip.
 */
export const PRIMARY_MIN_STEP = "1000";

const GREY = getCoreFamily("grey");

/**
 * Each standard's grades for a label, strictest first. WCAG's are its own AAA
 * and AA. APCA's are the Lc floors its Bronze guidance gives for body text (75)
 * and for other readable text such as labels (60), which its author pairs with
 * WCAG's 7:1 and 4.5:1.
 */
const GRADES: Record<ContrastStandard, ReadonlyArray<{ min: number; grade: string }>> = {
  wcag: [
    { min: 7, grade: "AAA" },
    { min: TEXT_CONTRAST_MIN.wcag, grade: "AA" },
  ],
  apca: [
    { min: 75, grade: "Lc 75" },
    { min: TEXT_CONTRAST_MIN.apca, grade: "Lc 60" },
  ],
};

/** How a label reads under one standard. */
export interface ContrastReading {
  /** Higher is better: the WCAG ratio, or the magnitude of APCA's Lc. */
  score: number;
  /** The figure as people write it, rounded down: "4.83:1", or "Lc 68". */
  display: string;
  /** The highest grade it clears ("AAA", "AA", "Lc 75", "Lc 60"), or null. */
  grade: string | null;
}

/** Read a label's contrast under `standard`. */
export function readContrast(label: PrimaryLabel, standard: ContrastStandard): ContrastReading {
  const score = standard === "apca" ? Math.abs(label.lc) : label.ratio;
  // Rounded down, never to nearest: Lc 59.6 written as "Lc 60" (or 4.497 as
  // "4.50:1") would show a passing figure beside a failing grade.
  const display =
    standard === "apca"
      ? `Lc ${Math.floor(score)}`
      : `${(Math.floor(score * 100) / 100).toFixed(2)}:1`;
  const grade = GRADES[standard].find((g) => score >= g.min)?.grade ?? null;
  return { score, display, grade };
}

/** The button label the resolver will put on this fill, and its contrast. */
export function primaryLabelFor(
  hex: string,
  neutralRamp: ColorRamp = GREY,
  standard: ContrastStandard = "wcag",
): PrimaryLabel {
  return pickPrimaryLabel(hex, neutralRamp, standard);
}

// ─── Accessible primary shades ──────────────────────────────────────────────

/**
 * True when a shade's resolved label clears the standard's text floor and the
 * fill isn't near-black or near-white.
 */
export function isAccessiblePrimary(
  hex: string | undefined,
  neutralRamp: ColorRamp = GREY,
  standard: ContrastStandard = "wcag",
): boolean {
  if (!hex) return false;
  const label = primaryLabelFor(hex, neutralRamp, standard);
  return (
    readContrast(label, standard).score >= TEXT_CONTRAST_MIN[standard] &&
    label.ratio <= PRIMARY_MAX_CONTRAST
  );
}

/** The brand-ramp steps that are valid primary colors, in ramp order. */
export function getAccessibleShades(
  ramp: ColorRamp,
  neutralRamp: ColorRamp = GREY,
  standard: ContrastStandard = "wcag",
): string[] {
  const first = CORE_STEPS.indexOf(PRIMARY_MIN_STEP);
  return CORE_STEPS.slice(first).filter((s) => isAccessiblePrimary(ramp[s]?.hex, neutralRamp, standard));
}

/**
 * Choose an accessible primary shade for `ramp`: keep `preferred` if it's still
 * accessible, otherwise snap to the nearest accessible shade by ramp position
 * (ties resolve to the darker / higher-contrast side). Falls back to `preferred`
 * only when the ramp has no accessible shade at all (not expected for real hues).
 */
export function pickAccessibleShade(
  ramp: ColorRamp,
  preferred: string,
  neutralRamp: ColorRamp = GREY,
  standard: ContrastStandard = "wcag",
): string {
  const valid = getAccessibleShades(ramp, neutralRamp, standard);
  if (valid.length === 0) return preferred;
  if (valid.includes(preferred)) return preferred;

  const target = CORE_STEPS.indexOf(preferred);
  let best = valid[0]!;
  let bestDist = Infinity;
  for (const s of valid) {
    const dist = Math.abs(CORE_STEPS.indexOf(s) - target);
    if (dist < bestDist || (dist === bestDist && CORE_STEPS.indexOf(s) > CORE_STEPS.indexOf(best))) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}
