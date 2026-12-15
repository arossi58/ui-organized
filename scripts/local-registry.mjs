#!/usr/bin/env node
/**
 * `pnpm local-registry`: rehearse a release without publishing anything.
 *
 * Builds every publishable package and checks its tarball the way `pnpm release`
 * does, then publishes the whole set to a Verdaccio registry on 127.0.0.1 and
 * keeps it running, so an app outside this repo can `npm install` the packages
 * exactly as a user would install them from npm. Ctrl+C stops it.
 *
 * Usage: pnpm local-registry [--skip-build] [--port <n>] [--exec "<command>"]
 *
 * `--exec` runs the command once everything is published, instead of serving,
 * then stops the registry and exits with the command's code. The command runs
 * from the repo root with the same isolated config as the publish, so npm and
 * pnpm inside it install from the local registry (and through it from npm),
 * and with UIORG_REGISTRY set to its URL. `pnpm smoke:registry` is the one
 * that matters: it runs `npm create @ui-organized` against what was published.
 *
 * ── Why a registry, not `workspace:*` or a tarball ──────────────────────────
 *
 * Every app in this repo, the release-gate examples included, reaches
 * `packages/` through `workspace:*`. That link sees files the tarball leaves
 * out, and resolves dependencies the monorepo's way. Installing a loose tarball
 * fixes the first and not the second: its own `@ui-organized/*` dependencies
 * still go to npm and come back as last release's code, or a 404. Only a
 * registry holding the whole set gives a fresh app what `changeset publish`
 * would ship: `workspace:*` rewritten by pnpm, every internal dependency at its
 * new version, every third-party dependency from npm.
 *
 * ── Why nothing can reach npm ───────────────────────────────────────────────
 *
 * `~/.npmrc` holds a real publish token. The guarantee is that this script
 * cannot read it, not that it is careful with it:
 *
 *   - pnpm and npm run with a throwaway user and global config, so `~/.npmrc`
 *     and the global npmrc are never loaded, and NPM_TOKEN, NODE_AUTH_TOKEN and
 *     every inherited npm_config_* are dropped from their environment.
 *   - That config's default registry, and its only credential, are the local
 *     registry's.
 *   - Before publishing, pnpm and npm are asked which config and registry they
 *     see. If either sees an npm token, another registry or another config file,
 *     it stops.
 *   - It stops if any package sets `publishConfig.registry`, which would
 *     override `--registry`.
 *   - Verdaccio never forwards a publish upstream, and `@ui-organized/*` has no
 *     uplink, so npm's published copies can't mix with these on install.
 *
 * ── Versions ────────────────────────────────────────────────────────────────
 *
 * Packages go up at the versions in their package.json. The registry's storage
 * is wiped at every start, so a re-run republishes the same versions with new
 * contents, and a test app has to drop its lockfile to see them (the summary
 * says how). Run `pnpm changeset version` first to rehearse the real next
 * version numbers.
 */

import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
  appendFileSync,
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

// ── Arguments ───────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
let skipBuild = false;
let port = 4873;
/** @type {string | undefined} */
let exec;
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--skip-build") skipBuild = true;
  else if (argv[i] === "--port") port = Number(argv[++i]);
  else if (argv[i] === "--exec") {
    exec = argv[++i];
    if (!exec) usage("--exec needs a command");
  }
  else usage(`unknown option ${argv[i]}`);
}
if (!Number.isInteger(port) || port < 1 || port > 65535) usage("--port needs a port number");

function usage(problem) {
  process.stderr.write(
    `\n✗ ${problem}\n  Usage: pnpm local-registry [--skip-build] [--port <n>] [--exec "<command>"]\n\n`,
  );
  process.exit(1);
}

const registry = `http://127.0.0.1:${port}/`;
const work = join(tmpdir(), `ui-organized-local-registry-${port}`);
const userNpmrc = join(work, "npmrc");
const globalNpmrc = join(work, "npmrc-global");
const verdaccioLog = join(work, "verdaccio.log");
const publishLog = join(work, "publish.log");

// ── Process lifetime ────────────────────────────────────────────────────────

/**
 * Set once Verdaccio is spawned. A holder rather than a `let` because the exit
 * handler below is registered first and may run before the spawn.
 *
 * @type {{ verdaccio?: import("node:child_process").ChildProcess }}
 */
const running = {};

/**
 * Verdaccio runs under `npx` in its own process group, so one signal to the
 * group stops both, and Ctrl+C reaches it only through here, not halfway.
 */
function stopVerdaccio() {
  const { verdaccio } = running;
  if (verdaccio?.pid && verdaccio.exitCode === null && verdaccio.signalCode === null) {
    try {
      process.kill(-verdaccio.pid, "SIGTERM");
    } catch {
      // Already gone.
    }
  }
}

process.on("exit", stopVerdaccio);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    stopVerdaccio();
    process.stdout.write("\n\nLocal registry stopped.\n\n");
    process.exit(0);
  });
}

function fail(message, logFile) {
  process.stderr.write(`\n✗ ${message}\n`);
  if (logFile && existsSync(logFile)) {
    const tail = readFileSync(logFile, "utf8").trimEnd().split("\n").slice(-40).join("\n");
    process.stderr.write(`\n  Last lines of ${logFile}:\n\n${tail}\n`);
  }
  process.stderr.write("\n");
  process.exit(1);
}

function step(title) {
  process.stdout.write(`\n▸ ${title}\n`);
}

/** Runs a command with its output on this terminal, and stops on failure. */
function run(command, args, what) {
  try {
    execFileSync(command, args, { cwd: repoRoot, stdio: "inherit" });
  } catch {
    fail(`${what} failed, so nothing was published.`);
  }
}

// ── The environment pnpm and npm publish from ───────────────────────────────

/**
 * The parent environment minus anything that carries npm configuration or a
 * credential, plus the throwaway config files. Every pnpm and npm call that can
 * talk to a registry gets this and nothing else.
 */
function isolatedEnv(extra = {}) {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (/^npm_config_/i.test(key)) continue;
    if (key === "NPM_TOKEN" || key === "NODE_AUTH_TOKEN") continue;
    env[key] = value;
  }
  return {
    ...env,
    npm_config_userconfig: userNpmrc,
    npm_config_globalconfig: globalNpmrc,
    ...extra,
  };
}

// ── The packages ────────────────────────────────────────────────────────────

/**
 * Every workspace package that isn't `private`: the set `changeset publish` and
 * `pnpm -r publish` both act on, read the same way `check-tarballs.mjs` reads it.
 */
function publishablePackages() {
  const listing = execFileSync("pnpm", ["list", "--recursive", "--depth", "-1", "--json"], {
    cwd: repoRoot,
    encoding: "utf8",
  });
  const packages = [];
  for (const { path } of JSON.parse(listing)) {
    const manifestPath = join(path, "package.json");
    if (!existsSync(manifestPath)) continue;
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    if (manifest.private) continue;
    packages.push({ name: manifest.name, version: manifest.version, manifest });
  }
  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

const packumentUrl = (name) => `${registry}${name.replace("/", "%2f")}`;

async function registryAnswers() {
  try {
    await fetch(`${registry}-/ping`, { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

// ── 1. Preflight ────────────────────────────────────────────────────────────

if (await registryAnswers()) {
  fail(
    `Something is already listening on ${registry}. Stop it (another \`pnpm local-registry\`?) or pass --port.`,
  );
}

const packages = publishablePackages();
const overridden = packages.filter((p) => p.manifest.publishConfig?.registry);
if (overridden.length > 0) {
  fail(
    `These packages set publishConfig.registry, which would override the local registry:\n` +
      overridden.map((p) => `    ${p.name}: ${p.manifest.publishConfig.registry}`).join("\n"),
  );
}

// ── 2. Build and check, as `pnpm release` does ──────────────────────────────

if (skipBuild) {
  step("Skipping the build (--skip-build): publishing whatever is in dist/ now");
} else {
  step("Building every publishable package");
  run(
    "pnpm",
    ["exec", "turbo", "run", "build", "--filter=./packages/*", "--filter=./packs/*"],
    "The build",
  );
}

step("Checking every tarball carries what its exports map promises");
run("node", ["scripts/check-tarballs.mjs"], "check:tarballs");

// ── 3. Start a fresh registry ───────────────────────────────────────────────

step(`Starting a fresh local registry on ${registry}`);

rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
writeFileSync(userNpmrc, "");
writeFileSync(globalNpmrc, "");

// `max_body_size` because Verdaccio's default, 10 MB, is smaller than some of
// these packages. `max_users: 1` because the only account is the one made below.
writeFileSync(
  join(work, "config.yaml"),
  `storage: ./storage
auth:
  htpasswd:
    file: ./htpasswd
    max_users: 1
uplinks:
  npmjs:
    url: https://registry.npmjs.org/
packages:
  "@ui-organized/*":
    access: $all
    publish: $authenticated
    unpublish: $authenticated
  "**":
    access: $all
    publish: $authenticated
    proxy: npmjs
max_body_size: 200mb
web:
  title: ui-organized (local)
log:
  type: stdout
  format: pretty
  level: warn
`,
);

// npx fetches Verdaccio itself from npm, so this one call names npm's registry.
// It still runs on the throwaway config, which has no token for it.
const verdaccio = spawn(
  "npx",
  ["--yes", "verdaccio@7", "--config", join(work, "config.yaml"), "--listen", `127.0.0.1:${port}`],
  {
    cwd: work,
    detached: true,
    env: isolatedEnv({ npm_config_registry: "https://registry.npmjs.org/" }),
    stdio: ["ignore", "pipe", "pipe"],
  },
);
running.verdaccio = verdaccio;
for (const stream of [verdaccio.stdout, verdaccio.stderr]) {
  stream.on("data", (chunk) => appendFileSync(verdaccioLog, chunk));
}

const started = Date.now();
while (!(await registryAnswers())) {
  if (verdaccio.exitCode !== null || verdaccio.signalCode !== null) {
    fail("Verdaccio exited before it started serving.", verdaccioLog);
  }
  // The first run downloads Verdaccio, which can take a minute.
  if (Date.now() - started > 180_000) {
    fail("Verdaccio didn't start within three minutes.", verdaccioLog);
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}
process.stdout.write(`  ✓ serving after ${((Date.now() - started) / 1000).toFixed(1)}s\n`);

verdaccio.on("exit", (code, signal) => {
  fail(`The local registry stopped unexpectedly (${signal ?? `exit ${code}`}).`, verdaccioLog);
});

// ── 4. A local-only account, and the config that holds its token ────────────

// What `npm adduser` sends. The token is good for this registry only and dies
// with its storage on the next start.
const account = await fetch(`${registry}-/user/org.couchdb.user:local`, {
  method: "PUT",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    _id: "org.couchdb.user:local",
    name: "local",
    password: "local-registry",
    type: "user",
    roles: [],
    date: new Date().toISOString(),
  }),
});
const { token } = await account.json().catch(() => ({}));
if (!account.ok || !token) {
  fail(`The local registry refused to create an account (HTTP ${account.status}).`, verdaccioLog);
}

writeFileSync(userNpmrc, `registry=${registry}\n//127.0.0.1:${port}/:_authToken=${token}\n`);
chmodSync(userNpmrc, 0o600);

// ── 5. Prove pnpm and npm can see nothing but the local registry ────────────

step("Confirming pnpm and npm can reach only the local registry");

function configValue(tool, key) {
  try {
    return execFileSync(tool, ["config", "get", key], {
      cwd: repoRoot,
      encoding: "utf8",
      env: isolatedEnv(),
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

const sameFile = (a, b) => existsSync(a) && existsSync(b) && realpathSync(a) === realpathSync(b);
const sameRegistry = (value) => value.replace(/\/+$/, "") === registry.replace(/\/+$/, "");
const unset = (value) => value === "" || value === "undefined" || value === "null";

const isolation = [
  ["pnpm publishes to the local registry", sameRegistry(configValue("pnpm", "registry"))],
  ["pnpm sees no npm token", unset(configValue("pnpm", "//registry.npmjs.org/:_authToken"))],
  ["npm publishes to the local registry", sameRegistry(configValue("npm", "registry"))],
  [
    "npm reads the throwaway user config, not ~/.npmrc",
    sameFile(configValue("npm", "userconfig"), userNpmrc),
  ],
  [
    "npm reads the throwaway global config",
    sameFile(configValue("npm", "globalconfig"), globalNpmrc),
  ],
];
for (const [what, ok] of isolation) process.stdout.write(`  ${ok ? "✓" : "✗"} ${what}\n`);
if (isolation.some(([, ok]) => !ok)) {
  fail("pnpm or npm can see more than the local registry, so nothing was published.");
}

// ── 6. Publish ──────────────────────────────────────────────────────────────

step(`Publishing ${packages.length} packages to ${registry}`);

const publishExit = await new Promise((resolve) => {
  const publish = spawn("pnpm", ["-r", "publish", "--registry", registry, "--no-git-checks"], {
    cwd: repoRoot,
    env: isolatedEnv(),
    stdio: ["ignore", "pipe", "pipe"],
  });
  let pending = "";
  const onData = (chunk) => {
    appendFileSync(publishLog, chunk);
    pending += chunk;
    const lines = pending.split("\n");
    pending = lines.pop();
    // npm's own one-line receipt per package: "+ @ui-organized/react@6.2.0".
    for (const line of lines)
      if (/^\+ @ui-organized\//.test(line)) process.stdout.write(`  ${line}\n`);
  };
  publish.stdout.on("data", onData);
  publish.stderr.on("data", onData);
  publish.on("close", resolve);
});
if (publishExit !== 0) fail("Publishing to the local registry failed.", publishLog);

// ── 7. Read back what landed ────────────────────────────────────────────────

step("Reading every package back from the local registry");

const problems = [];
const packuments = new Map();
for (const { name, version } of packages) {
  const response = await fetch(packumentUrl(name));
  const packument = response.ok ? await response.json() : null;
  if (!packument?.versions?.[version]) {
    problems.push(`${name}@${version} isn't on the local registry`);
    continue;
  }
  packuments.set(name, packument);
}

/**
 * Does `version` satisfy `range`? Enough of semver for the ranges a manifest
 * writes: `||` alternatives, space-joined comparators, `>=` `>` `<=` `<` `=`,
 * `^`, `~`, `*`, `x` and partial versions. Prerelease versions aren't handled.
 * Returns null for a range it can't read, and the caller then checks only that
 * the package is there.
 *
 * Hand-rolled because the only `semver` Node can resolve from the repo root is
 * the stray copy in ~/node_modules, which no workspace package declares.
 */
function satisfies(version, range) {
  const parse = (v) => {
    const m = /^v?(\d+|[x*])(?:\.(\d+|[x*]))?(?:\.(\d+|[x*]))?$/i.exec(v);
    if (!m) return null;
    return m
      .slice(1)
      .map((part) => (part === undefined || /[x*]/i.test(part) ? null : Number(part)));
  };
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  const v = parse(version);
  if (!v || v.includes(null)) return null;

  const test = (comparator) => {
    const m = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/.exec(comparator);
    const op = m?.[1] ?? "";
    const parts = m && parse(m[2]);
    if (!parts) return null;
    if (parts[0] === null) return true;
    const lo = parts.map((p) => p ?? 0);
    const depth = parts.findIndex((p) => p === null);
    const given = depth === -1 ? 3 : depth;
    // The exclusive upper bound for `^`, `~` and a partial or bare version.
    const bump = (i) => lo.map((p, j) => (j < i ? p : j === i ? p + 1 : 0));
    switch (op) {
      case ">=":
        return cmp(v, lo) >= 0;
      case ">":
        return given === 3 ? cmp(v, lo) > 0 : cmp(v, bump(given - 1)) >= 0;
      case "<":
        return cmp(v, lo) < 0;
      case "<=":
        return given === 3 ? cmp(v, lo) <= 0 : cmp(v, bump(given - 1)) < 0;
      case "^": {
        const i = lo[0] > 0 || given === 1 ? 0 : lo[1] > 0 || given === 2 ? 1 : 2;
        return cmp(v, lo) >= 0 && cmp(v, bump(i)) < 0;
      }
      case "~":
        return cmp(v, lo) >= 0 && cmp(v, bump(given === 1 ? 0 : 1)) < 0;
      default:
        return given === 3 ? cmp(v, lo) === 0 : cmp(v, lo) >= 0 && cmp(v, bump(given - 1)) < 0;
    }
  };

  let readable = false;
  for (const alternative of range.split("||")) {
    const comparators = alternative.trim().split(/\s+/).filter(Boolean);
    const results = (comparators.length ? comparators : ["*"]).map(test);
    if (results.includes(null)) continue;
    readable = true;
    if (results.every(Boolean)) return true;
  }
  return readable ? false : null;
}

// A consumer installs `dependencies`, `peerDependencies` and
// `optionalDependencies`. Each `@ui-organized/*` one has to be on this registry
// too, at a version its range accepts, or a user's install would fetch it from
// npm or fail; and none may still say `workspace:`.
for (const { name, version } of packages) {
  const published = packuments.get(name)?.versions?.[version];
  if (!published) continue;
  for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
    for (const [dep, range] of Object.entries(published[field] ?? {})) {
      if (String(range).startsWith("workspace:")) {
        problems.push(`${name} ${field} still says ${dep}@${range}`);
        continue;
      }
      if (!dep.startsWith("@ui-organized/")) continue;
      const target = packuments.get(dep);
      if (!target) {
        problems.push(`${name} needs ${dep}@${range}, which isn't published (private, or missing)`);
        continue;
      }
      const available = Object.keys(target.versions ?? {});
      const verdicts = available.map((v) => satisfies(v, String(range)));
      if (!verdicts.includes(null) && !verdicts.includes(true)) {
        problems.push(
          `${name} needs ${dep}@${range}, but the registry has ${available.join(", ")}`,
        );
      }
    }
  }
}

if (problems.length > 0) {
  fail(`What landed would install broken:\n${problems.map((p) => `    ${p}`).join("\n")}`);
}

const width = Math.max(...packages.map((p) => p.name.length));
for (const { name, version } of packages)
  process.stdout.write(`  ✓ ${name.padEnd(width)}  ${version}\n`);

// ── 8. Run a command against it, or serve until Ctrl+C ──────────────────────

if (exec) {
  step(`Running ${exec}`);
  const result = spawnSync("sh", ["-c", exec], {
    cwd: repoRoot,
    env: isolatedEnv({ UIORG_REGISTRY: registry }),
    stdio: "inherit",
  });
  // Stopping it is expected now, not the crash the exit listener reports.
  verdaccio.removeAllListeners("exit");
  stopVerdaccio();
  const code = result.status ?? 1;
  process.stdout.write(
    `\n${code === 0 ? "✓" : "✗"} ${exec} exited ${result.signal ?? code}. Local registry stopped; nothing was sent to npm.\n\n`,
  );
  process.exit(code);
}

const strayCopies = join(homedir(), "node_modules", "@ui-organized");
const strayWarning = existsSync(strayCopies)
  ? `
  ⚠ ${strayCopies} exists. Node and bundlers search upward
    for node_modules, so a test app anywhere under ${homedir()} will
    quietly load those stale copies instead of what you install. Make the app
    somewhere else, such as /tmp, or delete ~/node_modules.
`
  : "";

process.stdout.write(`
✓ ${packages.length} packages are on the local registry. Nothing was sent to npm.

  Browse them:  ${registry}
${strayWarning}
  To use them in a test app, give the app an .npmrc with these two lines:

    @ui-organized:registry=${registry}
    prefer-online=true

  then install what the docs say, for example:

    npm install @ui-organized/react @ui-organized/tokens

  Everything else still comes from npm, as it would for a user.

  Every run republishes the same versions with new contents, so after
  re-running this, refresh the app before testing again:

    rm -rf node_modules package-lock.json && npm install

  Ctrl+C stops the registry.
`);

// Verdaccio keeps the event loop alive; its exit handler above reports a crash.
