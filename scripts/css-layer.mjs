/**
 * Every stylesheet this design system ships sits in one cascade layer,
 * `ui-organized` (#225).
 *
 * An app's own CSS outside any layer then always wins over the library's,
 * whatever its specificity, and whatever order or chunk the two load in. Vue
 * and Svelte components import their own stylesheets, so a lazily loaded
 * route's CSS chunk can land after the app's CSS; unlayered, it beat the app's
 * overrides of equal specificity. In a layer it can't.
 *
 * One layer, not one per tier: inside it, the library's rules cascade exactly
 * as they did unlayered, by specificity and then source order.
 *
 * Each stylesheet is wrapped once, where it is first written into a package's
 * `dist` (core's copies and bundle, tokens' `variables.css`, and the table,
 * charts and blocks cores' bundles). Everything downstream copies or bundles
 * those files, so it is layered already, and wrapping it again would nest a
 * second layer, `ui-organized.ui-organized`, which would rank below the first.
 * `wrapInLayer` leaves a layered stylesheet alone for that reason, and
 * `check:tarballs` fails a package that ships any stylesheet `isLayered`
 * rejects.
 *
 * Angular's `overlay.css` stays outside the layer on purpose: its one rule has
 * to beat the CDK's own unlayered stylesheet.
 */
import { readFile, writeFile } from "node:fs/promises";

export const CSS_LAYER = "ui-organized";

const MARKER = `/* @ui-organized: every rule below is in the "${CSS_LAYER}" cascade layer. */`;

/** `css` with its comments and the contents of its strings blanked, so its braces can be counted. */
function structure(css) {
  let out = "";
  for (let i = 0; i < css.length; ) {
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i + 2);
      i = end < 0 ? css.length : end + 2;
      out += " ";
    } else if (css[i] === '"' || css[i] === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== css[i]) j += css[j] === "\\" ? 2 : 1;
      out += '""';
      i = j + 1;
    } else {
      out += css[i++];
    }
  }
  return out;
}

/**
 * True when every rule in `css` is inside an `@layer ui-organized { … }` block:
 * past its comments and a leading `@charset`, the stylesheet is nothing but such
 * blocks. A file `wrapInLayer` wrote is one block; a bundler's concatenation of
 * them (React's `index.css`, the table, charts and blocks bundles) is several.
 */
export function isLayered(css) {
  const open = new RegExp(`^\\s*@layer\\s+${CSS_LAYER}\\s*\\{`);
  let rest = structure(css).replace(/^\s*@charset\s+""\s*;/, "");
  let blocks = 0;
  while (rest.trim()) {
    const head = open.exec(rest);
    if (!head) return false;
    let depth = 1;
    let i = head[0].length;
    for (; i < rest.length && depth > 0; i++) {
      if (rest[i] === "{") depth++;
      else if (rest[i] === "}") depth--;
    }
    if (depth > 0) return false;
    rest = rest.slice(i);
    blocks++;
  }
  return blocks > 0;
}

/**
 * `css`, inside `@layer ui-organized { … }`. A leading `@charset` stays first,
 * as it must. An `@import` or `@namespace` can't go inside a layer block, and
 * none of the library's stylesheets has one, so meeting one is an error.
 */
export function wrapInLayer(css, file = "stylesheet") {
  if (isLayered(css)) return css;
  const charset = /^@charset "[^"]*";\s*/.exec(css)?.[0] ?? "";
  const body = css.slice(charset.length);
  const outside = /^\s*@(import|namespace)\b/m.exec(body.replace(/\/\*[\s\S]*?\*\//g, ""));
  if (outside) {
    throw new Error(`${file}: @${outside[1]} can't go inside @layer ${CSS_LAYER} { … }`);
  }
  return `${charset}${MARKER}\n@layer ${CSS_LAYER} {\n${body.trim()}\n}\n`;
}

/** Wrap the stylesheet at `path` in place. */
export async function layerFile(path) {
  const css = await readFile(path, "utf8");
  await writeFile(path, wrapInLayer(css, path));
}

/**
 * `css` with each top-level `@layer ui-organized { … }` block opened out into
 * its rules. For jsdom, which drops every rule inside `@layer` instead of
 * cascading it: `scripts/smoke-css.mjs` reads computed styles there, and checks
 * that the layer is present before it takes it away.
 */
export function unlayer(css) {
  const open = new RegExp(`^@layer\\s+${CSS_LAYER}\\s*\\{`);
  const opened = [];
  let out = "";
  for (let i = 0; i < css.length; ) {
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i + 2);
      const stop = end < 0 ? css.length : end + 2;
      out += css.slice(i, stop);
      i = stop;
    } else if (css[i] === '"' || css[i] === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== css[i]) j += css[j] === "\\" ? 2 : 1;
      out += css.slice(i, j + 1);
      i = j + 1;
    } else if (opened.length === 0 && css[i] === "@" && open.test(css.slice(i, i + 64))) {
      i += open.exec(css.slice(i, i + 64))[0].length;
      opened.push(true);
    } else if (css[i] === "{") {
      opened.push(false);
      out += css[i++];
    } else if (css[i] === "}") {
      if (!opened.pop()) out += "}";
      i++;
    } else {
      out += css[i++];
    }
  }
  return out;
}
