#!/usr/bin/env node
/**
 * Do the gates test the Ark UI that a fresh install gets?
 *
 * ── Why this exists ─────────────────────────────────────────────────────────
 *
 * The libraries declare caret ranges for `@ark-ui/*`, so a consumer's install
 * resolves the newest version in range. The lockfile resolves whatever it
 * resolved when it was last touched. Before 6.3.0 the two had drifted: users
 * got `@ark-ui/react` and `@ark-ui/vue` 5.40.1 and `@ark-ui/svelte` 5.25.2,
 * with zag 1.49, while every gate here ran 5.37.2, 5.39.1 and 5.24.1, with zag
 * 1.41 and 1.43. Ark pins its zag machines exactly, and the machines are where
 * behaviour lives (several parity scenarios record differences between zag
 * versions), so a green run said nothing about the versions people run.
 *
 * ── What it checks ──────────────────────────────────────────────────────────
 *
 * For every publishable workspace package (no `"private": true`), each
 * `@ark-ui/*` dependency: the version the lockfile installs, against the newest
 * version npm has that satisfies the declared range. Behind is a failure,
 * with the command that fixes it. Run before versioning and before a publish
 * (release.yml), so a release cannot go out tested against older machines
 * than it ships with.
 *
 *   node scripts/check-ark-current.mjs        # or: pnpm check:ark-current
 */

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const WATCHED = /^@ark-ui\//;

function workspace() {
  const result = spawnSync("pnpm", ["list", "--recursive", "--depth", "0", "--prod", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (result.status !== 0 || !result.stdout) {
    process.stderr.write(`✗ pnpm could not list the workspace\n${result.stderr ?? ""}\n`);
    process.exit(1);
  }
  return JSON.parse(result.stdout).filter((pkg) => pkg.name && !pkg.private);
}

/** Numeric compare of two release versions (npm ranges skip prereleases). */
function compare(a, b) {
  const pa = a.split(/[.-]/).map(Number);
  const pb = b.split(/[.-]/).map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** The newest version npm has in `range`, or `{ error }`. */
function newestInRange(name, range) {
  const result = spawnSync("npm", ["view", `${name}@${range}`, "version", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  let answer;
  try {
    answer = JSON.parse(result.stdout || "null");
  } catch {
    answer = undefined;
  }
  if (result.status !== 0 || answer == null || answer.error) {
    const reason =
      answer?.error?.summary ?? (result.stderr || result.error?.message || "no output").trim();
    return { error: reason.split("\n")[0] };
  }
  const versions = (Array.isArray(answer) ? answer : [answer]).filter((v) => !v.includes("-"));
  return { version: versions.sort(compare).at(-1) };
}

let failures = 0;
let checked = 0;
process.stdout.write("\nChecking the Ark UI each library is tested against…\n\n");
for (const pkg of workspace()) {
  const manifest = JSON.parse(readFileSync(join(pkg.path, "package.json"), "utf8"));
  for (const [name, dependency] of Object.entries(pkg.dependencies ?? {})) {
    if (!WATCHED.test(name)) continue;
    checked++;
    const range = manifest.dependencies?.[name];
    const tested = dependency.version;
    const { version: newest, error } = newestInRange(name, range);
    const id = `${pkg.name} → ${name}@${range}`;
    if (error) {
      failures++;
      process.stdout.write(`  ✗ ${id} could not be checked: ${error}\n`);
    } else if (compare(tested, newest) < 0) {
      failures++;
      process.stdout.write(
        `  ✗ ${id}: the lockfile tests ${tested}, a fresh install gets ${newest}\n`,
      );
    } else {
      process.stdout.write(`  ✓ ${id}: tests ${tested}, the newest in range\n`);
    }
  }
}

if (checked === 0) {
  process.stdout.write("✗ found no @ark-ui dependency to check; has the workspace moved?\n\n");
  process.exit(1);
}
process.stdout.write(
  failures === 0
    ? "\n✓ the gates test the Ark UI a fresh install gets\n\n"
    : `\n✗ ${failures} Ark UI dependency(ies) behind what users install. Refresh with\n` +
        "    pnpm update -r @ark-ui/react @ark-ui/vue @ark-ui/svelte\n" +
        "  and let every gate run on the result before releasing.\n\n",
);
process.exit(failures === 0 ? 0 : 1);
