#!/usr/bin/env node
/**
 * Release gate: does the *packed artifact* work the way a user runs it?
 *
 * This exists because `@ui-organized/cli@0.2.0` shipped completely
 * non-functional — every invocation produced no output and exit 0 — and the
 * whole unit suite was green. The bug was in the entry-point guard:
 *
 *     if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
 *
 * npm installs bins as symlinks, Node resolves `import.meta.url` through the
 * real path while `argv[1]` holds the symlink path, so the guard was always
 * false and `main()` never ran.
 *
 * No unit test could have caught it. Importing `main()` and calling it passes
 * whether or not the guard works — the guard is precisely the code an
 * import-based test bypasses. The only test that catches this class of bug packs
 * the tarball, installs it, and runs the bin **through the symlink** the way npx
 * does. So that is what this does.
 *
 * Failure mode being guarded against is silence, so every assertion checks for
 * *output*, not just an exit code.
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const pkgRoot = new URL("..", import.meta.url).pathname;
const work = mkdtempSync(join(tmpdir(), "uiorg-smoke-"));
let failures = 0;

const check = (name, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}\n`);
  if (!ok) failures++;
};

/**
 * Context, not an assertion.
 *
 * A separate marker on purpose: an earlier version rendered this as `✓` while
 * its own message said the condition was absent, so a run that proved nothing
 * looked like a run that proved something. If a line isn't a pass/fail, it must
 * not wear a tick.
 */
const note = (text) => process.stdout.write(`  · ${text}\n`);

/** Run a command, capturing stdout/stderr and the exit code rather than throwing. */
function attempt(file, args, options = {}) {
  try {
    const stdout = execFileSync(file, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...options });
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    return {
      code: typeof error.status === "number" ? error.status : 1,
      stdout: error.stdout ?? "",
      stderr: error.stderr ?? "",
    };
  }
}

try {
  // Pre-flight. Without this, an unbuilt package produces six cascading
  // failures that all look like CLI bugs — which is exactly what happened when
  // this first ran in CI, where nothing builds `@ui-organized/cli` (no other
  // workspace depends on it, so it isn't in any build filter's closure). The
  // `test:smoke` script now builds first; this is the guard for when that
  // stops being true.
  const built = join(pkgRoot, "dist", "cli.js");
  if (!existsSync(built)) {
    process.stderr.write(
      `\n✗ ${built} doesn't exist — the package isn't built.\n` +
        `  Run \`pnpm build\` in packages/cli first. This script cannot test an artifact that hasn't been produced.\n\n`,
    );
    process.exit(1);
  }

  process.stdout.write("\nPacking and installing the real artifact…\n");

  const packed = execFileSync("npm", ["pack", "--pack-destination", work, "--silent"], {
    cwd: pkgRoot,
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .pop();
  const tarball = join(work, packed);

  const app = join(work, "app");
  execFileSync("npm", ["init", "-y"], { cwd: work, stdio: "ignore" });
  execFileSync("mkdir", ["-p", app]);
  execFileSync("npm", ["init", "-y"], { cwd: app, stdio: "ignore" });
  execFileSync("npm", ["install", "--silent", "--no-audit", "--no-fund", tarball], {
    cwd: app,
    stdio: "ignore",
  });

  const bin = join(app, "node_modules", ".bin", "uiorg");
  check("the bin is installed", existsSync(bin), existsSync(bin) ? "" : `expected ${bin}`);

  // npm links bins rather than copying them, and it was the link that broke the
  // tool — so on POSIX this is a real assertion: if the bin isn't a symlink, the
  // run below isn't exercising the condition the bug needed. Windows gets .cmd
  // shims instead, which is legitimate, so there it's reported and not asserted.
  if (existsSync(bin)) {
    const linked = lstatSync(bin).isSymbolicLink();
    if (process.platform === "win32") {
      note("bin is a shim, not a symlink (Windows) — the original bug's condition isn't reproducible here");
    } else {
      check("the bin is a symlink — the condition that broke it", linked, linked ? "" : "npm copied it; this run proves less than it should");
    }
  }

  const help = attempt(bin, ["--help"]);
  check("`uiorg --help` prints help through the bin", help.stdout.includes("uiorg — UI Organized"), `exit ${help.code}, ${help.stdout.length} bytes`);
  check("`uiorg --help` exits 0", help.code === 0, `exit ${help.code}`);

  // Not just "prints something version-shaped": it has to match the package it
  // came from. A hardcoded constant reported 0.1.0 from a 0.2.0 tarball.
  const declared = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8")).version;
  const version = attempt(bin, ["--version"]);
  check(
    "`uiorg --version` matches the packed package.json",
    version.stdout.trim() === declared,
    `reported ${version.stdout.trim() || "(nothing)"}, packed ${declared}`,
  );

  // No arguments must be loud. When this exited 0 in silence, a completely
  // broken CLI was indistinguishable from a working one.
  const bare = attempt(bin, []);
  check("`uiorg` with no arguments prints usage", (bare.stdout + bare.stderr).includes("Usage"));
  check("`uiorg` with no arguments exits non-zero", bare.code !== 0, `exit ${bare.code}`);

  const unknown = attempt(bin, ["nonsense"]);
  check("an unknown command exits non-zero", unknown.code !== 0, `exit ${unknown.code}`);

  // A real run, so the gate covers more than argument parsing.
  const missing = attempt(bin, ["theme", join(work, "does-not-exist.zip")]);
  check("a missing bundle is reported, not swallowed", (missing.stdout + missing.stderr).length > 0 && missing.code !== 0, `exit ${missing.code}`);

  // @ui-organized/tokens is a devDependency that tsup bundles in. An import of
  // it left in dist would install fine here, where the workspace hoists it, and
  // fail for everyone else with ERR_MODULE_NOT_FOUND.
  const installed = join(app, "node_modules", "@ui-organized", "cli", "dist");
  // Statements only: the next steps print `import … from '@ui-organized/react'`
  // as advice, inside template strings.
  const statement = /^\s*(?:import|export)\b[^`\n]*\bfrom\s*["']@ui-organized\/|\b(?:import|require)\(\s*["']@ui-organized\//m;
  const leaked = readdirSync(installed)
    .filter((name) => name.endsWith(".js"))
    .filter((name) => statement.test(readFileSync(join(installed, name), "utf8")));
  check("dist imports no @ui-organized package", leaked.length === 0, leaked.join(", "));
  // Nor may the types: a .d.ts naming tokens' types fails to resolve for a consumer.
  const types = readdirSync(installed).filter((name) => name.endsWith(".d.ts"));
  const typed = types.filter((name) => readFileSync(join(installed, name), "utf8").includes("@ui-organized/"));
  check("dist types name no @ui-organized package", types.length > 0 && typed.length === 0, typed.join(", ") || `${types.length} .d.ts`);

  // Mode groups through the bin, which runs the bundled theme-document code:
  // split the multi-mode fixture into its brands, merge them back, apply that.
  const fixture = join(pkgRoot, "test", "fixtures", "multi-mode-theme.zip");
  const applied = attempt(bin, ["theme", fixture, "--cwd", app, "--offline", "--check"]);
  check(
    "`uiorg theme` reads a theme with mode groups",
    applied.code === 0 && applied.stdout.includes("Modes: Brand (teal*, violet) · Color (light*, dark)"),
    `exit ${applied.code}`,
  );
  for (const brand of ["teal", "violet"]) {
    attempt(bin, ["theme", fixture, "--cwd", app, "--offline", "--modes", brand, "--out", brand]);
  }
  const merged = attempt(bin, ["theme", "merge", join(app, "teal"), join(app, "violet"), "--group", "brand", "--names", "Teal,Violet", "--out", join(app, "merged")]);
  check("`uiorg theme merge` merges two themes", merged.code === 0 && existsSync(join(app, "merged", "theme.css")), `exit ${merged.code}${merged.stderr ? `: ${merged.stderr.trim()}` : ""}`);
  // The split left teal/ and violet/ in the app, each with a theme.css nothing
  // imports, so `theme` can't tell which is the app's and asks for --out.
  const reapplied = attempt(bin, ["theme", join(app, "merged"), "--cwd", app, "--offline", "--check", "--out", "src/styles"]);
  check(
    "the merged theme applies, its theme.css matching its theme.json",
    reapplied.code === 0 && reapplied.stdout.includes("Modes: Brand (teal*, violet)") && !reapplied.stdout.includes("doesn't match"),
    `exit ${reapplied.code}`,
  );

  // `uiorg create` from the tarball: the starters must ship in dist/templates/,
  // and every workspace range must become a published one, or the new app's
  // `npm install` fails on a protocol npm doesn't know.
  const versions = JSON.parse(readFileSync(join(installed, "templates", "versions.json"), "utf8"));
  for (const framework of ["react", "svelte", "vue", "angular"]) {
    const dir = join(work, `made-${framework}`);
    const made = attempt(bin, ["create", dir, "--framework", framework, "--with", "table", "--no-install", "--yes"]);
    const pkgPath = join(dir, "package.json");
    const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, "utf8")) : {};
    const ours = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([name]) => name.startsWith("@ui-organized/"));
    const wrong = ours.filter(([name, range]) => range !== versions[name]).map(([name, range]) => `${name}@${range}`);
    check(
      `\`uiorg create --framework ${framework}\` writes an app pinned to published versions`,
      made.code === 0 && ours.length > 0 && wrong.length === 0 && existsSync(join(dir, ".gitignore")),
      `exit ${made.code}${made.stderr ? `: ${made.stderr.trim()}` : ""}${wrong.length ? `; ${wrong.join(", ")}` : ""}`,
    );
  }

  // The pre-made themes ship in the tarball beside dist/, and are found from it.
  const listed = attempt(bin, ["theme", "list"]);
  check("`uiorg theme list` lists the pre-made themes", listed.code === 0 && /^ {2}brutalist /m.test(listed.stdout), `exit ${listed.code}`);
  const soft = join(work, "made-soft");
  const themed = attempt(bin, ["create", soft, "--framework", "vue", "--theme", "soft", "--no-install", "--offline", "--yes"]);
  const softCss = existsSync(join(soft, "src/theme/theme.css")) ? readFileSync(join(soft, "src/theme/theme.css"), "utf8") : "";
  check("`uiorg create --theme soft` starts on that theme", themed.code === 0 && softCss.includes("Nunito"), `exit ${themed.code}${themed.stderr ? `: ${themed.stderr.trim()}` : ""}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}

process.stdout.write(
  failures === 0
    ? "\n✓ The packed CLI works through the bin symlink.\n\n"
    : `\n✗ ${failures} smoke check${failures > 1 ? "s" : ""} failed — do not publish.\n\n`,
);
process.exit(failures === 0 ? 0 : 1);
