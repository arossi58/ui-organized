/**
 * Gate 4 — linting and token validation.
 *
 * Ten checks, run as one gate. They are orchestrated here rather than chained
 * with `&&` in package.json for two reasons: every check runs even when an
 * earlier one fails (so one broken thing doesn't hide five others), and the
 * results are written as structured JSON that the aggregator attributes back to
 * individual components.
 *
 * Writes `.quality/lint.json`. Exits non-zero if any check failed — this gate
 * blocks a merge.
 */
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync, globSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { builtinModules } from "node:module";
import { fileURLToPath } from "node:url";
import { chartStories } from "./chart-slugs.mjs";
import { kebab, slugForFilePath } from "./slug.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const QUALITY = resolve(root, ".quality");
mkdirSync(QUALITY, { recursive: true });

const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { cwd: root, encoding: "utf8", shell: false, ...opts });

const checks = [];
// `detail` is the failure explanation, so it is only recorded on failure —
// otherwise a passing token-contract check ships "token-contract.json is out of
// date" in the feed, which reads as a problem on a page whose whole job is
// telling you whether there is one.
const record = (name, ok, detail) => {
  checks.push({ name, status: ok ? "pass" : "fail", ...(ok ? {} : { detail }) });
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
  return ok;
};

/** Reported, counted, and shown on /quality — but does not fail the gate. */
const advise = (name, ok, detail) => {
  checks.push({ name, status: ok ? "pass" : "warn", ...(ok ? {} : { detail }) });
  console.log(`  ${ok ? "✓" : "!"} ${name}${detail && !ok ? ` — ${detail}` : ""}`);
  return ok;
};

console.log("\nLint & token validation\n");

// ── 1. ESLint ────────────────────────────────────────────────────────────────
// JSON to a file for the aggregator, and the human-readable form to the console,
// because a gate you can't read the output of is a gate you disable.
const eslintJson = resolve(QUALITY, "eslint.json");
run("pnpm", ["exec", "eslint", ".", "-f", "json", "-o", eslintJson]);
let eslintResults = [];
try {
  eslintResults = JSON.parse(readFileSync(eslintJson, "utf8"));
} catch {
  /* No parseable output; treated as no results below. */
}
const eslintErrors = eslintResults.reduce((n, f) => n + f.errorCount, 0);
const eslintWarnings = eslintResults.reduce((n, f) => n + f.warningCount, 0);
if (eslintErrors) {
  const pretty = run("pnpm", ["exec", "eslint", "."]);
  console.log(pretty.stdout ?? "");
}
record("eslint", eslintErrors === 0, `${eslintErrors} error(s), ${eslintWarnings} warning(s)`);

// ── 2. Stylelint ─────────────────────────────────────────────────────────────
const stylelintJson = resolve(QUALITY, "stylelint.json");
const stylelint = run("pnpm", [
  "exec",
  "stylelint",
  // The component CSS lives in @ui-organized/core, shared by all four
  // libraries. This glob said `packages/react/src` for a while after the CSS
  // moved, matched nothing, and the gate passed on zero files.
  "packages/core/src/**/*.css",
  // The data table owns its own stylesheet, in its own package — held to the
  // same rule, because a hard-coded color there breaks a theme just as
  // thoroughly.
  "packages/table-core/src/**/*.css",
  // And the charts', which theme Unovis from tokens: a hard-coded colour
  // there would survive every theme switch.
  "packages/charts-core/src/**/*.css",
  // And the blocks', which are page sections drawn from tokens alone.
  "packages/blocks-core/src/**/*.css",
  "-f",
  "json",
  "-o",
  stylelintJson,
]);
let stylelintResults = [];
try {
  stylelintResults = JSON.parse(readFileSync(stylelintJson, "utf8"));
} catch {
  /* no output */
}
const styleErrors = stylelintResults.reduce(
  (n, f) => n + f.warnings.filter((w) => w.severity === "error").length,
  0,
);
if (styleErrors) console.log(stylelint.stdout || stylelint.stderr || "");
record("stylelint", styleErrors === 0, `${styleErrors} error(s)`);

// ── 3. Prettier — advisory, on changed files only ────────────────────────────
// `prettier --check .` reports 530 files: this repo has a .prettierrc but has
// never been formatted against it. Reformatting everything is a legitimate
// change, but it is its own commit — bundled into a feature branch it buries the
// actual diff and collides with everything in flight.
//
// So the gate only looks at files this branch touched — and only ADVISES, never
// blocks. A blocking formatter over a codebase that predates it pushes people
// into exactly that mass reformat just to get a green build: running
// `prettier --write` over this branch's changed files produced a 12,000-line
// diff across 162 files, which is the argument for this rule in one number.
//
// Fix them deliberately: `pnpm exec prettier --write <files>`. Once the repo has
// had its one-time format pass, this can become blocking.
const PRETTIER_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|css|json|jsonc|md|yml|yaml)$/;
const base =
  run("git", ["merge-base", "HEAD", "origin/main"]).stdout?.trim() ||
  run("git", ["merge-base", "HEAD", "main"]).stdout?.trim();

if (!base) {
  checks.push({ name: "prettier", status: "skip", detail: "no merge base to diff against" });
  console.log("  · prettier — skipped (no merge base)");
} else {
  const changed = [
    ...(run("git", ["diff", "--name-only", "--diff-filter=ACMR", base, "HEAD"]).stdout ?? "").split(
      "\n",
    ),
    ...(run("git", ["diff", "--name-only", "--diff-filter=ACMR"]).stdout ?? "").split("\n"),
    ...(run("git", ["ls-files", "--others", "--exclude-standard"]).stdout ?? "").split("\n"),
  ]
    .map((f) => f.trim())
    .filter((f) => f && PRETTIER_EXT.test(f) && existsSync(resolve(root, f)));
  const unique = [...new Set(changed)];

  if (!unique.length) {
    checks.push({ name: "prettier", status: "pass", detail: "no changed files to check" });
    console.log("  · prettier — no changed files");
  } else {
    const prettier = run("pnpm", ["exec", "prettier", "--check", ...unique]);
    // Prettier writes its `[warn] <file>` lines to stderr, not stdout — reading
    // only stdout reported "0 of 245 unformatted" while six files were.
    const unformatted = `${prettier.stdout ?? ""}\n${prettier.stderr ?? ""}`
      .split("\n")
      .filter((line) => line.startsWith("[warn]") && !line.includes("Code style issues")).length;
    advise(
      "prettier",
      prettier.status === 0,
      `${unformatted} of ${unique.length} changed file(s) unformatted — ` +
        `\`pnpm exec prettier --write\` them`,
    );
  }
}

// ── 4. Token contract ────────────────────────────────────────────────────────
// The contract is DERIVED from the component CSS, so regenerating it and finding
// the checked-in file unchanged is the assertion: any new `var(--token)` a theme
// would have to supply shows up here as a diff. This is the check that would
// have caught the Theme Builder export that silently omitted `--dimension-*`.
//
// Four contracts, one per set of stylesheets: the components' (generated by
// `@ui-organized/core`, which owns the CSS), the data table's, the charts' and
// the blocks'. Each generator also copies its contract into every package that
// renders against it: core's into the four libraries, each engine's into its
// four adapters.
//
// The generator used to be invoked as `--filter @ui-organized/react
// gen:contract`. That script moved to `@ui-organized/core` when the CSS did, so
// the call had been failing silently and the diff below was comparing a file
// nothing had regenerated — a check that could not fail.
run("pnpm", ["--filter", "@ui-organized/core", "gen:contract"]);
run("pnpm", ["--filter", "@ui-organized/table-core", "gen:contract"]);
run("pnpm", ["--filter", "@ui-organized/charts-core", "gen:contract"]);
run("pnpm", ["--filter", "@ui-organized/blocks-core", "gen:contract"]);
// Every package's, by pathspec: the four generators also write their copies into
// the libraries and adapters (`mirrorPaths` in core's contract.ts), and a copy
// left out of a hand-kept list here could go stale unseen.
const contractDiff = run("git", ["diff", "--exit-code", "--", "packages/*/token-contract.json"]);
if (contractDiff.status !== 0) console.log(contractDiff.stdout ?? "");
/**
 * `git diff --exit-code` has three outcomes, not two: 0 is clean, 1 is a real
 * difference, and anything above that is git itself failing. Collapsing them
 * reported "token-contract.json is out of date" in CI when git had actually
 * refused to read the repository at all ("dubious ownership", because the job
 * runs in a container) — a message that sends you to regenerate a file that was
 * never wrong. The setup action now configures `safe.directory`; this makes the
 * failure legible if git ever fails for some other reason.
 */
if (contractDiff.status > 1) {
  record(
    "token-contract",
    false,
    `git could not diff the contracts (exit ${contractDiff.status}): ${(contractDiff.stderr ?? "").trim().split("\n")[0] || "no stderr"}`,
  );
} else {
  record(
    "token-contract",
    contractDiff.status === 0,
    "token-contract.json is out of date — commit the regenerated file",
  );
}

// ── 5. Typecheck (packages, tooling and examples) ────────────────────────────
// Scoped to packages and tooling on purpose: the apps have pre-existing type
// errors, which .github/actions/build-site works around by calling `vite build`
// directly. Gating on those here would make this red for reasons that have
// nothing to do with component quality.
//
// The examples are in because two of them hold Get Started's Svelte and Vue
// entries verbatim, under create-vite's tsconfig with TypeScript 6's
// `noUncheckedSideEffectImports`. A docs import a new app's type check rejects
// (`/styles` with no `.css` was one) fails here, on every PR, rather than in a
// reader's terminal. Examples without a `typecheck` script are skipped.
const typecheck = run("pnpm", ["run", "typecheck:packages"]);
if (typecheck.status !== 0) console.log(typecheck.stdout ?? "");
record("typecheck", typecheck.status === 0, "packages/*, tooling/* and examples/* must typecheck");

// ── 6. Undeclared imports ────────────────────────────────────────────────────
/**
 * Every package a package imports must be in its own manifest.
 *
 * This has now broken the build four times, always the same way and never
 * locally. pnpm hoists a copy into the workspace root, so an undeclared import
 * resolves fine on a developer's machine; in a clean CI checkout it does not,
 * and — worse — turbo has no dependency edge to order the builds by, so the
 * failure is a *race*. `@ui-organized/react-table` imported a type from
 * `@ui-organized/utils` without declaring it and built green here for months
 * before CI happened to schedule its `.d.ts` emit first:
 *
 *     error TS2307: Cannot find module '@ui-organized/utils'
 *
 * It is also a published-package bug. The emitted `.d.ts` references the type,
 * so a consumer type-checking against the package needs it installed — and
 * nothing in the tarball gate catches that, because the *files* are all present.
 *
 * Type-only imports count. `import type` is erased from the JavaScript but not
 * from the declarations, which is exactly the case that shipped.
 *
 * Every package, not only `@ui-organized/*` ones. The fifth break was core's
 * Stat importing `clsx`, which core does not declare. It resolved here from a
 * stray `~/node_modules` outside the workspace (see the stray-global-modules
 * note), so nothing local failed, while CI's clean install failed core's build
 * in setup and took every job down with it for four days.
 */
const BUILTINS = new Set(builtinModules);
/**
 * The package a bare specifier belongs to (`@ark-ui/svelte/navigation-menu` →
 * `@ark-ui/svelte`), or null for a Node built-in, a `#` import map entry, or
 * text that only looks like an import inside a string, which an npm name never
 * spells (the CLI writes `@ui-organized\/react` in a pattern).
 */
function packageOf(specifier) {
  if (specifier.startsWith("node:") || specifier.startsWith("#")) return null;
  const parts = specifier.split("/");
  const name = specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  if (BUILTINS.has(name)) return null;
  return /^(@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/.test(name) ? name : null;
}

const undeclared = [];
for (const manifestPath of globSync("packages/*/package.json", { cwd: root })) {
  const dir = resolve(root, dirname(manifestPath));
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(resolve(root, manifestPath), "utf8"));
  } catch {
    continue;
  }
  const declared = new Set([
    ...Object.keys(manifest.dependencies ?? {}),
    ...Object.keys(manifest.peerDependencies ?? {}),
    ...Object.keys(manifest.devDependencies ?? {}),
  ]);
  const sources = globSync("src/**/*.{ts,tsx,mts,svelte,vue}", { cwd: dir });
  const used = new Set();
  for (const file of sources) {
    const text = readFileSync(resolve(dir, file), "utf8");
    // Only real import/export statements — `@ui-organized/react` appears in
    // `@ui-organized/cli`'s prose a dozen times, and the CLI resolves the
    // *user's* copy at runtime rather than importing its own.
    for (const m of text.matchAll(
      /(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*["']([^"'./][^"']*)["']/g,
    )) {
      const name = packageOf(m[1]);
      if (name) used.add(name);
    }
    for (const m of text.matchAll(/(?:^|\n)\s*import\s*["']([^"'./][^"']*)["']/g)) {
      const name = packageOf(m[1]);
      if (name) used.add(name);
    }
  }
  for (const name of used) {
    if (name !== manifest.name && !declared.has(name)) {
      undeclared.push(`${manifest.name} imports ${name}`);
    }
  }
}
record(
  "declared-deps",
  undeclared.length === 0,
  undeclared.length ? undeclared.join("; ") : undefined,
);

// ── 7. Orphaned visual baselines ─────────────────────────────────────────────
// Only meaningful once Storybook has been built; skipped rather than failed
// otherwise, so `pnpm quality:lint` works standalone.
if (existsSync(resolve(root, "apps/storybook/storybook-static/index.json"))) {
  const prune = run("node", ["scripts/quality/prune-baselines.mjs", "--check"]);
  if (prune.status !== 0) console.log(prune.stderr ?? "");
  record("visual-baselines", prune.status === 0, "orphaned baselines — run prune-baselines.mjs");
} else {
  checks.push({ name: "visual-baselines", status: "skip", detail: "no Storybook build" });
  console.log("  · visual-baselines — skipped (no Storybook build)");
}

// ── 8. Component manifest ────────────────────────────────────────────────────
// The manifest is DERIVED from the libraries' export barrels, like the token
// contract above, and the same assertion holds: rescanning and finding the
// committed files unchanged. It is what the MCP server answers from and what
// `@ui-organized/mcp` ships, so a component exported without a rescan does not
// exist as far as an agent can tell — which is how `TableReorderToggle` and
// `TableSelectionFooter` went out in 6.0.0. A scan that changes nothing leaves
// the files byte-identical, timestamps included, so a clean tree diffs clean.
const MANIFEST_FILES = [
  "manifest/components.json",
  "manifest/latest-hashes.json",
  "manifest/frameworks",
];
const scan = run("pnpm", ["--filter", "@ui-organized/code-connect", "scan"]);
if (scan.status !== 0) {
  console.log(scan.stdout ?? "", scan.stderr ?? "");
  record("component-manifest", false, `the code-connect scan failed (exit ${scan.status})`);
} else {
  const manifestDiff = run("git", ["diff", "--exit-code", "--", ...MANIFEST_FILES]);
  if (manifestDiff.status !== 0) console.log(manifestDiff.stdout ?? "");
  // Three outcomes, not two — see the token-contract check above.
  if (manifestDiff.status > 1) {
    record(
      "component-manifest",
      false,
      `git could not diff the manifest (exit ${manifestDiff.status}): ${(manifestDiff.stderr ?? "").trim().split("\n")[0] || "no stderr"}`,
    );
  } else {
    record(
      "component-manifest",
      manifestDiff.status === 0,
      "manifest/ is out of date — run `pnpm --filter @ui-organized/code-connect scan` and commit it",
    );
  }
}

// ── 9. Fixed version groups ──────────────────────────────────────────────────
/**
 * Every package in a changesets `fixed` group carries the group's one version.
 *
 * `changeset version` keeps them together. A hand edit does not, and nothing
 * else notices: `@ui-organized/mcp` went from 0.1.0 to 6.0.0 by hand, in a PR
 * that also added a changeset, so no Release run could publish that state and
 * the next `changeset version` skipped 6.0.0 entirely. `uiorg init` pins mcp to
 * the library's version, so a group that drifts apart is a pin that 404s.
 *
 * Versions come from pnpm, so a group member that is not in the workspace at
 * all (renamed, or misspelt in the config) fails here as well.
 */
let fixedGroups;
try {
  fixedGroups = JSON.parse(readFileSync(resolve(root, ".changeset/config.json"), "utf8")).fixed;
} catch {
  fixedGroups = undefined;
}
let workspaceVersions;
try {
  workspaceVersions = new Map(
    JSON.parse(run("pnpm", ["list", "--recursive", "--depth", "-1", "--json"]).stdout).map(
      (pkg) => [pkg.name, pkg.version],
    ),
  );
} catch {
  workspaceVersions = undefined;
}
if (!fixedGroups || !workspaceVersions) {
  record(
    "fixed-versions",
    false,
    fixedGroups
      ? "pnpm could not list the workspace"
      : ".changeset/config.json has no readable `fixed` groups",
  );
} else {
  const drift = [];
  for (const group of fixedGroups) {
    const byVersion = new Map();
    for (const name of group) {
      const version = workspaceVersions.get(name) ?? "not in the workspace";
      byVersion.set(version, [...(byVersion.get(version) ?? []), name]);
    }
    if (byVersion.size < 2) continue;
    // The version most of the group shares is the group's; the rest drifted.
    const [groupVersion] = [...byVersion].sort((a, b) => b[1].length - a[1].length)[0];
    for (const [version, names] of byVersion) {
      if (version === groupVersion) continue;
      drift.push(`${names.join(", ")}: ${version}, not the group's ${groupVersion}`);
    }
  }
  record(
    "fixed-versions",
    drift.length === 0,
    `${drift.join("; ")} — version the group with \`changeset version\`, never by hand`,
  );
}

// ── 10. Chart pages ──────────────────────────────────────────────────────────
// CI narrows the browser gates to the chart pages a change can reach, and reads
// which pages those are from the story files (chart-slugs.mjs). A chart that no
// story file of its own imports is on no page, so a change to it would narrow
// the gates to nothing and pass. Every chart react-charts exports must be.
{
  const exported = [
    ...readFileSync(resolve(root, "packages/react-charts/src/index.ts"), "utf8").matchAll(
      /export\s*\{[^}]*\}\s*from\s*"\.\/components\/(\w+)\//g,
    ),
  ].map((m) => m[1]);
  const pages = chartStories();
  const missing = exported.filter((name) => !pages.get(kebab(name))?.has(name));
  record(
    "chart-pages",
    exported.length > 0 && missing.length === 0,
    exported.length
      ? `no ${missing.map((n) => `${n}.stories.tsx`).join(", ")} importing ${missing.join(", ")} from @ui-organized/react-charts`
      : "found no components exported from packages/react-charts/src/index.ts",
  );
}

// ── Attribute findings to components ─────────────────────────────────────────
const byComponent = {};
const attribute = (filePath, messages, source) => {
  const slug = slugForFilePath(filePath);
  if (!slug) return;
  const entry = (byComponent[slug] ??= { errors: 0, warnings: 0, messages: [] });
  for (const m of messages) {
    const isError = m.severity === 2 || m.severity === "error";
    if (isError) entry.errors++;
    else entry.warnings++;
    if (isError && entry.messages.length < 5) {
      entry.messages.push({
        source,
        rule: m.ruleId ?? m.rule,
        line: m.line,
        text: m.message ?? m.text,
      });
    }
  }
};
for (const file of eslintResults) attribute(file.filePath, file.messages, "eslint");
for (const file of stylelintResults) attribute(file.source, file.warnings, "stylelint");
// Only components with actual errors belong in the map — warnings alone must not
// paint a component's Tokens cell red.
for (const [slug, entry] of Object.entries(byComponent)) {
  if (!entry.errors) delete byComponent[slug];
}

const failed = checks.filter((c) => c.status === "fail");
const warned = checks.filter((c) => c.status === "warn");
writeFileSync(
  resolve(QUALITY, "lint.json"),
  JSON.stringify(
    { status: failed.length ? "fail" : warned.length ? "warn" : "pass", checks, byComponent },
    null,
    2,
  ) + "\n",
);

console.log(
  failed.length
    ? `\n✗ ${failed.length} of ${checks.length} checks failed: ${failed.map((c) => c.name).join(", ")}\n`
    : warned.length
      ? `\n✓ no blocking failures (advisory: ${warned.map((c) => c.name).join(", ")})\n`
      : `\n✓ all ${checks.length} checks passed\n`,
);
process.exit(failed.length ? 1 : 0);
