/**
 * The derived token contract for this package: every CSS custom property the
 * chart stylesheets consume but do not define, and which a theme is therefore
 * responsible for supplying.
 *
 * The derivation is `@ui-organized/core`'s — reused rather than copied, because
 * two implementations of "which tokens does this CSS need" is exactly how the
 * two answers drift apart. Only the paths differ, and they are this package's.
 *
 * Run as `pnpm --filter @ui-organized/charts-core gen:contract`. The checked-in
 * file is asserted up to date by the lint gate (`pnpm quality:lint` regenerates
 * it and diffs), so a new `var(--token)` shows up as a diff rather than as a
 * theme that silently renders wrong.
 */
import { writeFileSync } from "node:fs";
// Reached by relative path rather than by package specifier, and deliberately:
// this has to run before anything in the workspace has been built, which rules
// out `@ui-organized/core/contract` (that resolves to dist). It is the same
// cross-package reach `core`'s own generator already makes to mirror its
// contract into `packages/react`.
import { deriveContract } from "../../core/src/contract.js";

const CONTRACT_PATH = "token-contract.json";

const contract = deriveContract("src");
const { optional } = contract;

// The brand palette's blocks (`.chart--palette-brand` and its children in
// chart.css) re-point the categorical slots and the sequential steps at the
// brand tokens. They declare them without defining them: every theme still
// supplies the slots, which vis.css reads on every chart. So a token those
// blocks alone declare, and the stylesheets read, stays in the contract. The
// blocks' own names for the theme's slots (`--chart-categorical-N`) are
// defined there, and stay out.
const BRAND_BLOCK = /\.chart--palette-brand(?:\s*>\s*\*)?\s*\{([^}]*)\}/g;
const names = (css: string) => [...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!);
const declaredOutside = new Set(names(contract.css.replace(BRAND_BLOCK, "")));
const repointed = [...contract.css.matchAll(BRAND_BLOCK)].flatMap((m) => names(m[1]!));
const required = [
  ...new Set([
    ...contract.required,
    ...repointed.filter(
      (name) =>
        name.startsWith("--color-") && contract.used.has(name) && !declaredOutside.has(name),
    ),
  ]),
].sort();
const body = {
  $comment:
    "GENERATED — do not edit. Every CSS custom property the ui-organized chart stylesheets consume but do not define; a theme must supply all of them. Regenerate with `pnpm --filter @ui-organized/charts-core gen:contract`.",
  tokens: required,
  // Written only when there are some, as core does; see `Contract.optional`.
  ...(Object.keys(optional).length ? { optional } : {}),
};
writeFileSync(CONTRACT_PATH, `${JSON.stringify(body, null, 2)}\n`, "utf8");
console.log(`✓ ${CONTRACT_PATH} — ${required.length} tokens a theme must supply`);
