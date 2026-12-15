#!/usr/bin/env node
/**
 * Copies the repo's starters (`templates/*`) into `dist/templates/`, which is
 * what `uiorg create` reads in the published CLI, and writes
 * `dist/templates/versions.json`.
 *
 * The starters depend on the workspace's own packages as `workspace:*`, which
 * means nothing outside this repo. versions.json maps each of them to
 * `^<version>` as this checkout has it, and `uiorg create` writes those ranges
 * into the new project's package.json. `pnpm release` builds after
 * `changeset version`, so a published CLI pins the versions published with it.
 *
 * Runs as tsup's `onSuccess`, after tsup has cleaned and rebuilt dist/. The
 * CLI's turbo.json lists templates/ and the libraries' package.json files as
 * build inputs, or turbo would replay a cached dist/ with stale starters.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const repoRoot = join(pkgRoot, "..", "..");
const source = join(repoRoot, "templates");
const target = join(pkgRoot, "dist", "templates");

/** Build output, installs and the monorepo's bookkeeping: never part of a starter. */
const SKIP = new Set(["node_modules", "dist", ".angular", ".turbo", ".variants", "CHANGELOG.md"]);

/** Every workspace package's version, by name. */
const workspace = new Map();
for (const group of ["packages", "packs"]) {
  for (const dir of readdirSync(join(repoRoot, group))) {
    const manifest = join(repoRoot, group, dir, "package.json");
    if (!existsSync(manifest)) continue;
    const { name, version } = JSON.parse(readFileSync(manifest, "utf8"));
    if (name && version) workspace.set(name, version);
  }
}

mkdirSync(target, { recursive: true });
const versions = {};
const starters = readdirSync(source, { withFileTypes: true }).filter(
  (entry) => entry.isDirectory() && existsSync(join(source, entry.name, "template.json")),
);
for (const { name: framework } of starters) {
  const from = join(source, framework);
  cpSync(from, join(target, framework), {
    recursive: true,
    filter: (path) => !SKIP.has(basename(path)),
  });
  const pkg = JSON.parse(readFileSync(join(from, "package.json"), "utf8"));
  for (const deps of [pkg.dependencies, pkg.devDependencies]) {
    for (const [dep, range] of Object.entries(deps ?? {})) {
      if (!range.startsWith("workspace:")) continue;
      const version = workspace.get(dep);
      if (!version)
        throw new Error(`templates/${framework} depends on ${dep}, which isn't in the workspace`);
      versions[dep] = `^${version}`;
    }
  }
}
const sorted = Object.fromEntries(Object.entries(versions).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(join(target, "versions.json"), `${JSON.stringify(sorted, null, 2)}\n`);
process.stdout.write(
  `Copied ${starters.length} starters to dist/templates/, pinning ${Object.keys(sorted).length} packages\n`,
);
