/**
 * Resolves the theme's typefaces into loadable stylesheet links, and emits the
 * `fonts.ts` module in the export bundle.
 *
 * ── Why this file exists ────────────────────────────────────────────────────
 *
 * `theme.css` *names* its typefaces (`--type-font-heading: 'Oswald', sans-serif`)
 * but nothing in the bundle ever *fetched* them. A consumer who followed the
 * install instructions exactly got the theme's metrics — sizes, weights, leading —
 * rendered in the fallback typeface. It looks deliberate, so it doesn't get
 * reported as a bug.
 *
 * ── Why not just `@import` in theme.css ─────────────────────────────────────
 *
 * It's the obvious fix and it's the wrong one:
 *
 * - It hides the font behind a second round trip. `@import` is invisible to the
 *   preload scanner, so the browser has to fetch and parse `theme.css` before it
 *   discovers a font request exists. A `<link>` in the head is found immediately,
 *   and fonts are already the most render-blocking asset on a page.
 * - It hard-codes a third-party CDN into a token artifact. Self-hosting would
 *   then mean hand-editing generated output after every re-export, and
 *   hotlinking Google Fonts carries GDPR exposure in the EU.
 * - There's no opt-out that survives regeneration.
 *
 * Loading *strategy* — subsetting, `font-display`, preloading only the
 * above-the-fold weight — is legitimately app-specific. So the bundle exports the
 * metadata and the recommended markup and lets the app decide, which serves both
 * the drop-it-in case and the self-hosting case. Same treatment icons already
 * get: something the CSS can't express, given its own artifact and a documented
 * mount rather than being forced into the stylesheet.
 */

import {
  canonicalGroups,
  combinations,
  fontLinkTags,
  fontsModuleSource,
  isV1Expressible,
  staticDeps,
  themeFontsFromRoles,
  type FontRole,
  type ThemeFont,
} from "@ui-organized/tokens/theme-document";
import { scopeInputs } from "../state/deriveTheme";
import type { BuilderState } from "../state/themeState";

export { fontLinkTags, type ThemeFont };

/**
 * The theme's typefaces as one entry per family.
 *
 * Deduplicated by family, because heading and body are the same font more often
 * than not (the design system's own default is Inter for both) — two `<link>`s
 * to the same family would be a wasted request. When they do share, the weight
 * sets are merged so the single request covers both roles.
 *
 * One `href` per family, never a combined multi-family URL: the endpoint drops an
 * unknown family from a multi-family request *silently*, answering 200 with that
 * font simply missing. Per-family requests keep one bad name from taking the
 * others down with it.
 */
export function resolveThemeFonts(state: BuilderState): ThemeFont[] {
  const groups = canonicalGroups(state.modeGroups);
  if (isV1Expressible(groups, staticDeps(groups))) {
    return themeFontsFromRoles([
      { family: state.headingFamily, weights: state.headingWeights },
      { family: state.bodyFamily, weights: state.bodyWeights },
    ]);
  }
  // With modes, every family any combination sets: a brand with its own
  // heading font needs that font loaded too.
  const roles: FontRole[] = combinations(groups).flatMap((selection) => {
    const t = scopeInputs(state.base, groups, selection).inputs;
    return [
      { family: t.headingFamily, weights: t.headingWeights },
      { family: t.bodyFamily, weights: t.bodyWeights },
    ];
  });
  return themeFontsFromRoles(roles);
}

// ─── fonts.ts (the exported module) ──────────────────────────────────────────

/**
 * Emit `fonts.ts`: data only, so a build step can generate the tags without
 * regex-parsing the CSS for family names. The text lives in the tokens package
 * (`fontsModuleSource`), which `uiorg theme merge` writes too.
 */
export function buildFontsModule(state: BuilderState): string {
  return fontsModuleSource(resolveThemeFonts(state));
}
