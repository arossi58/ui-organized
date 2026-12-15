#!/usr/bin/env node
/**
 * The starters as people download them, rendered by the built CLI's
 * `uiorg create` exactly as `npm create @ui-organized` renders them: no
 * extras, `workspace:*` swapped for the versions this CLI was built with, the
 * package (and Angular's project) named `my-app`.
 *
 * Usage:
 *   node scripts/build-starters.mjs --zip <dir>    ui-organized-<framework>-starter.zip each
 *   node scripts/build-starters.mjs --tree <dir>   <dir>/<framework>/, unzipped
 *
 * `--zip` is what assemble-site.mjs calls for _site/starters/, the downloads
 * on Get Started. They are built with the site, so production, which is only
 * ever promoted by a release, serves zips pinned to what that release put on
 * npm. `--tree` is what release.yml pushes to the `starters` branch for
 * `npx degit arossi58/ui-organized/<framework>#starters my-app`.
 *
 * Needs packages/cli built (its dist/templates/ is what it renders), which
 * every caller has already done.
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const cli = join(repoRoot, "packages", "cli", "dist", "cli.js");
const FRAMEWORKS = ["react", "svelte", "vue", "angular"];

const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : resolve(args[at + 1] ?? "");
};
const zipDir = option("--zip");
const treeDir = option("--tree");
if (!zipDir && !treeDir) {
  process.stderr.write("\n✗ Usage: node scripts/build-starters.mjs --zip <dir> | --tree <dir>\n\n");
  process.exit(1);
}
if (!existsSync(join(repoRoot, "packages", "cli", "dist", "templates", "versions.json"))) {
  process.stderr.write(
    "\n✗ packages/cli/dist/templates/ is missing. Build the CLI first: pnpm --filter @ui-organized/cli build\n\n",
  );
  process.exit(1);
}

/** Rendered by the CLI into a scratch dir: <scratch>/<framework>/my-app. */
const scratch = mkdtempSync(join(tmpdir(), "uiorg-starters-"));
const rendered = {};
for (const framework of FRAMEWORKS) {
  const dir = join(scratch, framework, "my-app");
  mkdirSync(dirname(dir), { recursive: true });
  execFileSync(
    process.execPath,
    [cli, "create", dir, "--framework", framework, "--no-install", "--yes"],
    {
      // Not the repo's checkout: `create` would print its next steps for pnpm.
      env: { ...process.env, npm_config_user_agent: "npm" },
      stdio: ["ignore", "ignore", "inherit"],
    },
  );
  rendered[framework] = dir;
}

/** Every file under `dir`, relative, sorted, so each zip lists them the same way every time. */
function files(dir) {
  const out = [];
  const walk = (at) => {
    for (const entry of readdirSync(at).sort()) {
      const path = join(at, entry);
      if (statSync(path).isDirectory()) walk(path);
      else out.push(relative(dir, path));
    }
  };
  walk(dir);
  return out;
}

if (zipDir) {
  // JSZip is the marketing site's (the Theme Builder zips its exports with it).
  const require = createRequire(join(repoRoot, "apps", "marketing", "package.json"));
  const JSZip = require("jszip");
  // Stamped with the commit's time, not the clock's, so a rebuild of the same
  // commit gives the same bytes.
  const stamp = new Date(
    Number(
      process.env.SOURCE_DATE_EPOCH ??
        execFileSync("git", ["log", "-1", "--format=%ct"], {
          cwd: repoRoot,
          encoding: "utf8",
        }).trim(),
    ) * 1000,
  );
  mkdirSync(zipDir, { recursive: true });
  for (const framework of FRAMEWORKS) {
    const name = `ui-organized-${framework}-starter`;
    const zip = new JSZip();
    for (const file of files(rendered[framework])) {
      zip.file(
        `${name}/${file.split("\\").join("/")}`,
        readFileSync(join(rendered[framework], file)),
        {
          date: stamp,
          // Its implicit folder entries would carry the clock's time.
          createFolders: false,
        },
      );
    }
    const bytes = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 9 },
    });
    writeFileSync(join(zipDir, `${name}.zip`), bytes);
    process.stdout.write(`  ✓ ${name}.zip  ${(bytes.length / 1024).toFixed(0)} KB\n`);
  }
}

if (treeDir) {
  mkdirSync(treeDir, { recursive: true });
  for (const framework of FRAMEWORKS) {
    const target = join(treeDir, framework);
    rmSync(target, { recursive: true, force: true });
    // A copy, not a rename: the scratch dir and the target may sit on different disks.
    cpSync(rendered[framework], target, { recursive: true });
    const shown = relative(process.cwd(), target);
    process.stdout.write(`  ✓ ${shown.startsWith("..") ? target : shown}/\n`);
  }
}

rmSync(scratch, { recursive: true, force: true });
