/**
 * The derived token contract for this package: every CSS custom property the
 * block stylesheets consume but do not define, and which a theme is therefore
 * responsible for supplying.
 *
 * The derivation is `@ui-organized/core`'s — reused rather than copied, because
 * two implementations of "which tokens does this CSS need" is exactly how the
 * two answers drift apart. Only the paths differ, and they are this package's.
 *
 * Run as `pnpm --filter @ui-organized/blocks-core gen:contract`. The checked-in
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
import { CORE_HOOKS, deriveContract, mirrorPaths } from "../../core/src/contract.js";

const CONTRACT_PATH = "token-contract.json";

// Optional hooks: the blocks' own (BLOCK_HOOKS), and core's SectionHeader type
// hooks, which the blocks' heading rules read too. A page may set them, no
// theme has to. Listed apart from the tokens, so the lint gate's diff shows a
// new one.
const { required, hooks, optional } = deriveContract("src", {
  hooks: new RegExp(`^--block-|${CORE_HOOKS.source}`),
});
const body = {
  $comment:
    "GENERATED — do not edit. Every CSS custom property the ui-organized block stylesheets consume but do not define; a theme must supply all of them. Regenerate with `pnpm --filter @ui-organized/blocks-core gen:contract`.",
  tokens: required,
  hooks,
  // Written only when there are some, as core does; see `Contract.optional`.
  ...(Object.keys(optional).length ? { optional } : {}),
};
// The four adapters ship it too, as `@ui-organized/<library>-blocks/token-contract.json`.
for (const path of [CONTRACT_PATH, ...mirrorPaths("-blocks")]) {
  writeFileSync(path, `${JSON.stringify(body, null, 2)}\n`, "utf8");
}
console.log(
  `✓ ${CONTRACT_PATH} — ${required.length} tokens a theme must supply, ${hooks.length} optional hooks`,
);
