/**
 * The typefaces a theme names, as loadable Google Fonts stylesheets, and the
 * `fonts.ts` module the Theme Builder's export carries.
 *
 * Shared so the builder, the CLI's `theme merge` and anything else that writes
 * a bundle agree on the URLs and the module text. The builder's own
 * `buildFonts.ts` explains why fonts are a separate artifact rather than an
 * `@import` in theme.css.
 */

import { isGroup } from "./dtcg.js";
import { readBuilderInputs, readDocumentModes } from "./read.js";
import { combinations } from "./model.js";

export interface ThemeFont {
  family: string;
  /** Ascending, deduplicated: the order the `css2` endpoint requires. */
  weights: number[];
  /** The `css2` stylesheet URL for exactly this family and these weights. */
  href: string;
}

/** Ascending and deduplicated. */
export function normalizeWeights(weights: number[]): number[] {
  return [...new Set(weights)].sort((a, b) => a - b);
}

/**
 * The Google Fonts `css2` stylesheet URL for one family and its weights: one
 * family per request (an unknown family is dropped from a multi-family request
 * without an error), weights ascending (`wght@700;400` is rejected), the family
 * name percent-encoded.
 */
export function googleFontsHref(family: string, weights: number[]): string {
  const wght = normalizeWeights(weights).join(";");
  return `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${wght}&display=swap`;
}

/** A role's family and the weights it uses. */
export interface FontRole {
  family: string | undefined;
  weights: Record<string, number> | readonly number[] | undefined;
}

/**
 * One entry per family across `roles`, the weights of every role that uses it
 * merged, in first-use order. Heading and body share a family more often than
 * not, and two requests for one family would be a wasted round trip.
 */
export function themeFontsFromRoles(roles: readonly FontRole[]): ThemeFont[] {
  const byFamily = new Map<string, Set<number>>();
  for (const { family, weights } of roles) {
    if (!family) continue;
    const set = byFamily.get(family) ?? new Set<number>();
    for (const weight of Object.values(weights ?? {})) {
      if (Number.isFinite(weight)) set.add(weight);
    }
    byFamily.set(family, set);
  }
  return [...byFamily.entries()].map(([family, weights]) => {
    const list = normalizeWeights([...weights]);
    return { family, weights: list, href: googleFontsHref(family, list) };
  });
}

/**
 * Every typeface a theme.json uses, across every combination of modes: a
 * brand mode with its own heading font adds that family, so one set of tags
 * loads whatever the page switches to.
 */
export function themeFontsFromDocument(doc: unknown): ThemeFont[] {
  if (!isGroup(doc)) return [];
  const { groups } = readDocumentModes(doc);
  const roles: FontRole[] = [];
  for (const selection of combinations(groups)) {
    const inputs = readBuilderInputs(doc, selection);
    roles.push(
      { family: inputs.headingFamily, weights: inputs.headingWeights },
      { family: inputs.bodyFamily, weights: inputs.bodyWeights },
    );
  }
  return themeFontsFromRoles(roles);
}

/** The `<link>` block for the document head. */
export function fontLinkTags(fonts: readonly ThemeFont[]): string {
  return [
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    ...fonts.map((f) => `<link rel="stylesheet" href="${f.href}">`),
  ].join("\n");
}

/**
 * The `fonts.ts` module: data only, so a build step can generate the tags
 * without regex-parsing the CSS for family names. No imports: an unused one is
 * a hard error under `noUnusedLocals`, the default in the Vite React template.
 */
export function fontsModuleSource(fonts: readonly ThemeFont[]): string {
  const entries = fonts
    .map(
      (f) =>
        `  {\n` +
        `    family: ${JSON.stringify(f.family)},\n` +
        `    weights: [${f.weights.join(", ")}],\n` +
        `    href: ${JSON.stringify(f.href)},\n` +
        `  },`,
    )
    .join("\n");

  return `/**
 * Font configuration exported from the UI Organized Theme Builder.
 *
 * theme.css names these families but cannot load them. A stylesheet @import
 * would sit behind an extra round trip (it's invisible to the browser's preload
 * scanner) and would hard-code a CDN into your tokens. Add the tags below to
 * your document head instead, use \`themeFonts\` to generate them at build
 * time, or ignore both and self-host the files.
 *
${fontLinkTags(fonts)
  .split("\n")
  .map((line) => ` *   ${line}`)
  .join("\n")}
 *
 * One entry per family, one request each: the Google Fonts endpoint drops an
 * unknown family from a multi-family request silently, answering 200 with that
 * font missing.
 */
export interface ThemeFont {
  family: string;
  /** Ascending and deduplicated, as the css2 endpoint requires. */
  weights: readonly number[];
  href: string;
}

export const themeFonts: readonly ThemeFont[] = [
${entries}
];
`;
}
