/**
 * Derives the library's **token contract**: every CSS custom property the
 * component stylesheets consume but do not define, and which a theme is
 * therefore responsible for supplying.
 *
 * This exists because of a real, silent failure. A Theme Builder export re-skinned
 * the whole semantic layer but never emitted `--dimension-*` or `--z-index-*` —
 * theme-independent layout constants nobody thinks of as part of a "theme".
 * Nothing threw: the build was green and the console was clean, the sidebar just
 * quietly rendered at 185px instead of 240px and every portalled overlay lost its
 * z-index and stacked on DOM order.
 *
 * So the contract is derived from the CSS itself, never hand-listed. It is
 * checked in as `token-contract.json` and asserted up to date by
 * `src/contract.test.ts`; `apps/marketing`'s theme-builder tests read the
 * same file to assert a generated theme declares every name in it — the check
 * that would have caught the original bug.
 *
 * Run as `pnpm --filter @ui-organized/core gen:contract`. Paths are relative to
 * the package root, which is the cwd for both that script and vitest.
 */

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const SRC_DIR = "src";
export const CONTRACT_PATH = "token-contract.json";
/** The four libraries, each of which ships every contract it renders against. */
export const LIBRARIES = ["react", "svelte", "vue", "angular"] as const;

/**
 * Where a contract is copied, from its package's root: each library's package,
 * or with a `suffix` each library's adapter (`-charts` writes
 * `../react-charts/token-contract.json` and so on).
 *
 * An app reads the contract of the package it installed, at
 * `@ui-organized/<package>/token-contract.json`, and an `exports` map can't
 * reach into a dependency's files, so each package carries a copy (#222).
 * `@ui-organized/cli` reads React's out of a consumer's install. The lint gate
 * regenerates every copy and fails on a difference.
 */
export const mirrorPaths = (suffix = ""): string[] =>
  LIBRARIES.map((library) => `../${library}${suffix}/token-contract.json`);

export const MIRROR_PATHS = mirrorPaths();
export const VARIABLES_CSS = "../tokens/output/variables.css";

/**
 * Custom properties Ark UI (really @zag-js) writes inline at runtime, then
 * expects our CSS to read back. They carry measured geometry, animation timing
 * derived from content size, and machine progress — values that only exist once
 * the component has laid out. A theme cannot supply them and must not try, so
 * they are excluded from the contract rather than added to variables.css.
 *
 * The names are zag's, not ours. Grep the relevant `*.connect.js` in
 * node_modules/@zag-js/<machine>/dist before adding one, and add it only when
 * our own CSS actually reads it.
 */
export const RUNTIME_PROVIDED = new Set([
  // Popover/tooltip measurements, the collapsible's animated height, the
  // segmented control's indicator box.
  "--reference-width",
  "--height",
  "--width",
  "--top",
  "--left",
  // Marquee — every timing value is computed from content width and `speed`.
  "--marquee-duration",
  "--marquee-delay",
  "--marquee-spacing",
  "--marquee-loop-count",
  "--marquee-translate",
  // Carousel — slide geometry from `slidesPerPage`/`spacing`.
  "--slide-item-size",
  "--slide-spacing",
  "--slides-per-page",
  // QR code — module grid sized from the encoded payload.
  "--qrcode-width",
  "--qrcode-height",
  "--qrcode-pixel-size",
  // Machine progress: Steps' completion bar, Timer's countdown fraction, and
  // the progress circle's stroke geometry.
  "--percent",
  "--value",
  // The angle slider's current rotation, written on the root beside `--value`.
  // The dial's arc and its thumb's counter-rotation both read it back.
  "--angle",
  "--radius",
  "--circumference",
  "--offset",
  // Floating panel drag position.
  "--x",
  "--y",
  // Tour stacks backdrop/spotlight/content and tags each with its layer index.
  "--tour-layer",
  // Tree view tags every node with its nesting level; indentation is computed
  // from it rather than from a per-level rule.
  "--depth",
  // The drawer's swipe: how far a drag has got toward closed (the backdrop
  // fades with it), and how hard the release was (a fling shortens the exit).
  "--drawer-swipe-progress",
  "--drawer-swipe-strength",
  // Ours, not zag's: CodeBlock writes the widest line number's digit count on
  // its <pre>, and the line-number gutter is sized from it.
  "--code-block-digits",
  // Ours: React, Svelte and Vue write the document's scroll height on a
  // tooltip step's backdrop, so it spans the page zag measures its cutout in.
  "--tour-document-height",
  // Ours: every library's Pagination writes its full row's width on the root
  // while the row shows its compact form (`fitPagination`), so the root still
  // asks a parent sized by its content for the room the numbers need.
  "--pagination-full-width",
  // Ours: every library's ImageCropper writes its picture's width over its
  // height on the viewport as the picture loads (`trackImageCropperFit`), and
  // the viewport takes that shape.
  "--image-cropper-ratio",
]);

/**
 * Custom properties core's base.css declares from the page's markup, which the
 * other packages' stylesheets (table-core, blocks-core) read without declaring
 * them. base.css reaches every library, so no theme supplies them, and no
 * library writes them inline either, which keeps them out of `RUNTIME_PROVIDED`
 * and so out of the state contract.
 */
export const BASE_PROVIDED = new Set([
  // 1, or -1 under dir="rtl", from the nearest `dir` attribute. Read with a
  // fallback of 1 wherever a logical property can't follow the direction.
  "--direction-sign",
]);

/**
 * Tokens a theme may set and base.css defaults, so none has to. They ship in
 * variables.css and the Theme Builder exports them, but a theme written before
 * they existed defines none, and every tool that checks a theme against the
 * contract treats a missing token as a broken theme and stops.
 *
 * `optional` does the same for a token whose default is another token. These
 * default to a plain value. A package other than core reads them with that
 * value as the fallback, since it can be installed beside an older core whose
 * base.css lacks them.
 */
export const BASE_DEFAULTED = new Set([
  "--border-width",
  "--shadow-x",
  "--shadow-y",
  "--shadow-blur",
  "--color-shadow",
]);

// ─── Reading ─────────────────────────────────────────────────────────────────

/** Every `.css` file under a directory, recursively, in stable order. */
export function cssFiles(dir: string = SRC_DIR): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...cssFiles(path));
    else if (entry.name.endsWith(".css")) out.push(path);
  }
  return out.sort();
}

export interface Usage {
  /** Distinct fallback literals seen for this token across all stylesheets. */
  fallbacks: Set<string>;
  /**
   * How many times it is referenced as a bare `var(--name)`.
   *
   * Counted per *occurrence*, not per name: aggregating only the fallbacks means
   * one file dropping its fallback hides behind the nine other files that kept
   * theirs, and the check silently passes.
   */
  bare: number;
}

/**
 * `var(--name)` / `var(--name, fallback)` → name → how it is referenced.
 *
 * A fallback runs to the paren that closes its own `var(`, so it may hold a
 * `calc()` or another `var()`: `var(--block-gutter, clamp(var(--spacing-space-05), …))`.
 * A `var()` inside a fallback is a usage too, so scanning resumes inside it
 * rather than after it.
 */
export function usages(css: string): Map<string, Usage> {
  const found = new Map<string, Usage>();
  const re = /var\(\s*(--[\w-]+)\s*(,)?/g;
  for (let match = re.exec(css); match; match = re.exec(css)) {
    const name = match[1]!;
    const usage = found.get(name) ?? { fallbacks: new Set<string>(), bare: 0 };
    if (match[2] === undefined) {
      usage.bare += 1;
    } else {
      let depth = 1;
      let end = re.lastIndex;
      for (; end < css.length && depth > 0; end++) {
        if (css[end] === "(") depth += 1;
        else if (css[end] === ")") depth -= 1;
      }
      usage.fallbacks.add(css.slice(re.lastIndex, end - 1).trim());
    }
    found.set(name, usage);
  }
  return found;
}

/**
 * `--name:` opening a declaration → a property the library defines for itself.
 *
 * The leading `\s*` is load-bearing: a declaration is commonly preceded by a
 * comment or blank line, so anchoring straight to `^`/`;`/`{` misses it and the
 * property is wrongly reported as one the theme must supply.
 */
export function declarations(css: string): Set<string> {
  return new Set([...css.matchAll(/(?:^|[;{])\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]!));
}

/** `--name: value;` pairs from a generated stylesheet. */
export function tokenValues(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const [, name, value] of css.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    // First declaration wins — `:root` is emitted before the per-mode blocks, and
    // a mode block only ever re-states colors, which carry no fallbacks anyway.
    if (!out.has(name!)) out.set(name!, value!.trim());
  }
  return out;
}

// ─── Deriving ────────────────────────────────────────────────────────────────

export interface Contract {
  /** Concatenated source of every component stylesheet, comments stripped. */
  css: string;
  /** Every `var()` reference found, with its fallbacks and bare-usage count. */
  used: Map<string, Usage>;
  /** Names the library declares itself. */
  declared: Set<string>;
  /** The contract: consumed, not self-declared, not supplied at runtime. */
  required: string[];
  /** Optional hooks: consumed, matching `hooks`, and always with a fallback. */
  hooks: string[];
  /**
   * Optional tokens, each with the token it falls back to: every use is
   * `var(--name, var(--other))`, and `--other` is itself required.
   *
   * This is how the library adds a token to themes already out there. A theme
   * written before the token existed doesn't define it, and the component
   * draws `--other`, the value it always drew. Kept out of `required` because
   * every tool that checks a theme against this file (react-vite, the CLI, at
   * whatever version a project has) treats a missing `required` token as a
   * broken theme and stops.
   */
  optional: Record<string, string>;
}

export interface ContractOptions {
  /**
   * The package's own optional hooks, such as `/^--block-/`: custom properties
   * a page *may* set to adjust the library, which its stylesheets always read
   * with a fallback and never declare, so they inherit from wherever the page
   * sets them. No theme has to supply them, so they stay out of the contract.
   * A hook read bare once is a requirement after all, and lands in `required`.
   */
  hooks?: RegExp;
}

export function deriveContract(
  dir: string = SRC_DIR,
  { hooks: hookPattern }: ContractOptions = {},
): Contract {
  // Comments go first: prose is not usage. The overlay stacking rules explain
  // zag's mechanism by quoting `z-index: var(--z-index)` verbatim, and left in
  // place that sentence enters the contract as a token every theme must ship.
  const css = cssFiles(dir)
    .map((file) => readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""))
    .join("\n");
  const used = usages(css);
  const declared = declarations(css);
  const consumed = [...used.keys()]
    .filter(
      (name) =>
        !declared.has(name) &&
        !RUNTIME_PROVIDED.has(name) &&
        !BASE_PROVIDED.has(name) &&
        !BASE_DEFAULTED.has(name),
    )
    .sort();
  const isHook = (name: string) => !!hookPattern?.test(name) && used.get(name)!.bare === 0;
  const hooks = consumed.filter(isHook);
  const tokens = consumed.filter((name) => !isHook(name));
  const fallsBackTo = new Map(
    tokens.flatMap((name) => {
      const target = tokenFallback(used.get(name)!);
      return target && target !== name ? [[name, target] as const] : [];
    }),
  );
  // Only onto a token every theme defines. That target is never optional
  // itself: the `var()` naming it counts as a bare use.
  const optional = Object.fromEntries(
    [...fallsBackTo].filter(([, target]) => tokens.includes(target)),
  );
  const required = tokens.filter((name) => !(name in optional));
  return { css, used, declared, required, hooks, optional };
}

/**
 * The one token a name always falls back to, or undefined. Never read bare,
 * and every fallback is the same plain `var(--other)`.
 */
function tokenFallback({ bare, fallbacks }: Usage): string | undefined {
  if (bare > 0 || fallbacks.size !== 1) return undefined;
  return /^var\(\s*(--[\w-]+)\s*\)$/.exec([...fallbacks][0]!)?.[1];
}

/**
 * Core's own optional hooks: SectionHeader's type (`SECTION_HEADER_HOOKS`). A
 * page may set them and no theme has to, so they are listed apart from the
 * tokens, under `hooks`.
 */
export const CORE_HOOKS = /^--section-header-/;

export function writeContract(): string[] {
  const { required, hooks, optional } = deriveContract(SRC_DIR, { hooks: CORE_HOOKS });
  const body = {
    $comment:
      "GENERATED — do not edit. `tokens`: every CSS custom property the ui-organized component stylesheets consume but do not define; a theme must supply all of them. `optional`: tokens a theme may also supply, each with the token the components draw in its place when it doesn't. Regenerate with `pnpm --filter @ui-organized/core gen:contract`.",
    tokens: required,
    hooks,
    optional,
  };
  const json = JSON.stringify(body, null, 2) + "\n";
  for (const path of [CONTRACT_PATH, ...MIRROR_PATHS]) writeFileSync(path, json, "utf8");
  return required;
}

/**
 * The state contract — what a library must *emit*, as opposed to what a theme
 * must supply. Re-exported here so `@ui-organized/core/contract` stays the one
 * Node-only entry point.
 */
export * from "./stateContract.js";
