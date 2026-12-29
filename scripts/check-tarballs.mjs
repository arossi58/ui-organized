#!/usr/bin/env node
/**
 * Does every publishable package's tarball contain the files its own
 * `exports` map points at?
 *
 * ── Why this needs a gate rather than a look ────────────────────────────────
 *
 * npm decides a tarball's contents from `files`, and **falls back to
 * `.gitignore` when there is no `files` field**. `@ui-organized/angular`'s
 * `styles.css` and `overlay.css` are generated at build time and therefore
 * gitignored, so without an explicit `files` list the two stylesheets its own
 * `exports` map advertises would be absent from the published package. The
 * install succeeds, the import resolves to nothing, and the first sign of
 * trouble is an unstyled app in someone else's project.
 *
 * Nothing else catches it. A workspace consumer resolves through symlinks to the
 * package directory, where every file exists whether or not it would be
 * published — so the smoke gates, the parity harness and every app in this repo
 * all pass against a package that would ship broken. The only way to know is to
 * pack it and look inside, which is what this does.
 *
 * Checks, per package:
 *   - `README.md` and `LICENSE` are present (both are in every `files` list, and
 *     a package published without them has no front page on npm)
 *   - something was emitted into `dist/`
 *   - every path in `exports`, `main` and `types` exists in the tarball,
 *     including wildcard subpaths like `./components/*`
 *   - no test, spec or test-fixture file is in it. The Svelte packages keep
 *     their tests beside the source in `src/lib`, `svelte-package` copies
 *     everything there into `dist`, and for several releases they shipped
 *     dozens of test modules with their declarations and maps.
 *   - every stylesheet it ships is inside the `ui-organized` cascade layer
 *     (#225, scripts/css-layer.mjs), so an app's own CSS outside a layer always
 *     beats it. Two exceptions, on purpose: Angular's `overlay.css`, whose one
 *     rule has to beat the CDK's unlayered stylesheet, and the CLI's starter
 *     templates and pre-made themes, whose CSS becomes the app's own.
 *
 * `pnpm pack` builds nothing, so run this after `pnpm build`.
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { isLayered } from "./css-layer.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

/**
 * Every package that goes to npm — **derived, not listed**.
 *
 * This was a hardcoded array of thirteen, and it drifted: five publishable
 * packages (`export`, `react-vite`, `resolver`, `schema`, `token-io`) were
 * missing from it while its own comment claimed the omissions were private. They
 * are not private, so `changeset publish` will publish them the moment anything
 * bumps them — and the gate that exists to stop a package shipping broken was
 * silently not looking at them.
 *
 * A list that has to be kept in step with the filesystem is a list that will
 * fall out of step with it again, so this reads the filesystem. `private: true`
 * is the only thing that keeps a package out, which is exactly the rule npm
 * itself applies.
 *
 * And then it drifted a second way: it read `packages/` alone, while
 * `packs/ui-organized` publishes too. Every version of
 * `@ui-organized/pack-ui-organized` on npm is four files and no `dist/`,
 * because `pnpm release` never built it either. So the workspace is asked, all
 * of it, through pnpm, which reads `pnpm-workspace.yaml` the way `changeset
 * publish` does.
 */
function publishablePackages() {
  const listing = execFileSync("pnpm", ["list", "--recursive", "--depth", "-1", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const dirs = [];
  for (const { path } of JSON.parse(listing)) {
    const manifest = join(path, "package.json");
    if (!existsSync(manifest)) continue;
    try {
      if (JSON.parse(readFileSync(manifest, "utf8")).private) continue;
    } catch {
      // An unparseable manifest is a real problem, but not this gate's to
      // diagnose — include it and let `pnpm pack` fail with a better message.
    }
    dirs.push(relative(repoRoot, path));
  }
  return dirs.sort();
}

const PACKAGES = publishablePackages();

// `angular` rather than `packages/angular`: that is where nearly all of them
// live, and anything outside it keeps its full path.
const label = (dir) => dir.replace(/^packages\//, "");
const WIDTH = Math.max(15, ...PACKAGES.map((dir) => label(dir).length));

/** Every file path an `exports` map points at, at any depth. */
function exportTargets(node, out = new Set()) {
  if (typeof node === "string") {
    if (node.startsWith("./")) out.add(node.slice(2));
  } else if (Array.isArray(node)) {
    for (const value of node) exportTargets(value, out);
  } else if (node && typeof node === "object") {
    for (const value of Object.values(node)) exportTargets(value, out);
  }
  return out;
}

/**
 * A wildcard target is satisfied by *any* file matching it, because the subpath
 * a consumer asks for is not knowable from here — `./components/*` promises that
 * `dist/components/<anything>` resolves, and the failure it guards against is
 * the directory being absent entirely.
 */
function satisfied(target, names) {
  if (!target.includes("*")) return names.has(target);
  const prefix = target.slice(0, target.indexOf("*"));
  return [...names].some((name) => name.startsWith(prefix) && name !== prefix);
}

/** A test module, spec or test fixture, compiled or not, with its maps and declarations. */
const TEST_FILE = /\.(test|spec|fixture)\./;

/** A stylesheet that ships outside the `ui-organized` layer on purpose. */
const unlayeredOnPurpose = (pkg, file) =>
  (pkg === "angular" && (file === "overlay.css" || file === "dist/overlay.css")) || (pkg === "cli" && /^(dist\/templates|themes)\//.test(file));

let failures = 0;
const outDir = mkdtempSync(join(tmpdir(), "uio-pack-"));

process.stdout.write(`\nPacking ${PACKAGES.length} publishable packages…\n\n`);

try {
  for (const dir of PACKAGES) {
    const pkgDir = join(repoRoot, dir);
    const name = label(dir);
    let manifest;
    try {
      manifest = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8"));
    } catch {
      process.stdout.write(`  ✗ ${name.padEnd(WIDTH)} no package.json\n`);
      failures++;
      continue;
    }
    try {
      execFileSync("pnpm", ["pack", "--pack-destination", outDir], {
        cwd: pkgDir,
        stdio: ["ignore", "pipe", "pipe"],
        encoding: "utf8",
      });
    } catch (error) {
      process.stdout.write(`  ✗ ${name.padEnd(WIDTH)} pnpm pack failed\n`);
      process.stdout.write(`      ${(error.stderr || error.message).split("\n")[0]}\n`);
      failures++;
      continue;
    }

    const tarball = readdirSync(outDir).find((file) =>
      file.startsWith(`${manifest.name.replace("@", "").replace("/", "-")}-`),
    );
    if (!tarball) {
      process.stdout.write(`  ✗ ${name.padEnd(WIDTH)} packed, but no tarball found\n`);
      failures++;
      continue;
    }

    // `tar tzf` rather than a dependency: this script lives at the repo root,
    // where the convention is `node:` builtins only.
    const names = new Set(
      execFileSync("tar", ["tzf", join(outDir, tarball)], { encoding: "utf8" })
        .split("\n")
        .filter((line) => line.startsWith("package/"))
        .map((line) => line.slice("package/".length))
        .filter(Boolean),
    );

    const problems = [];
    for (const required of ["README.md", "LICENSE"]) {
      if (!names.has(required)) problems.push(`missing ${required}`);
    }
    if (![...names].some((file) => file.startsWith("dist/"))) problems.push("nothing in dist/");

    const tests = [...names].filter((file) => TEST_FILE.test(file)).sort();
    if (tests.length) {
      const shown = tests.slice(0, 3).join(", ");
      problems.push(`ships ${tests.length} test file(s): ${shown}${tests.length > 3 ? ", …" : ""}`);
    }

    const sheets = [...names]
      .filter((file) => file.endsWith(".css") && !TEST_FILE.test(file) && !unlayeredOnPurpose(name, file))
      .sort();
    if (sheets.length) {
      const unpacked = join(outDir, `${tarball}.d`);
      mkdirSync(unpacked);
      execFileSync("tar", ["xzf", join(outDir, tarball), "-C", unpacked]);
      const outside = sheets.filter((file) => !isLayered(readFileSync(join(unpacked, "package", file), "utf8")));
      if (outside.length) {
        const shown = outside.slice(0, 3).join(", ");
        problems.push(
          `${outside.length} stylesheet(s) outside the ui-organized layer: ${shown}${outside.length > 3 ? ", …" : ""}`,
        );
      }
    }

    const targets = exportTargets(manifest.exports);
    for (const field of ["main", "types", "module"]) {
      const value = manifest[field];
      if (typeof value === "string" && value.startsWith("./")) targets.add(value.slice(2));
    }
    for (const target of [...targets].sort()) {
      if (!satisfied(target, names)) problems.push(`exports → ./${target} is not in the tarball`);
    }

    const distCount = [...names].filter((file) => file.startsWith("dist/")).length;
    if (problems.length) {
      failures++;
      process.stdout.write(`  ✗ ${name.padEnd(WIDTH)} ${String(names.size).padStart(4)} files\n`);
      for (const problem of problems) process.stdout.write(`      • ${problem}\n`);
    } else {
      process.stdout.write(
        `  ✓ ${name.padEnd(WIDTH)} ${String(names.size).padStart(4)} files ` +
          `(${distCount} in dist), ${targets.size} exports targets all present\n`,
      );
    }
  }
} finally {
  rmSync(outDir, { recursive: true, force: true });
}

process.stdout.write(
  failures === 0
    ? "\n✓ every tarball carries what its exports map promises\n\n"
    : `\n✗ ${failures} package(s) would publish broken\n\n`,
);
process.exit(failures === 0 ? 0 : 1);
