#!/usr/bin/env node
/**
 * Release gate for the starters: does each one build, and does a theme change
 * really need nothing outside `src/theme/`?
 *
 * Usage: `node scripts/smoke-starters.mjs <react|svelte|vue|angular>`
 *        `pnpm smoke:registry` (every framework, through `npm create`)
 *
 * A starter (`templates/<framework>`, copied out by `uiorg create`) promises
 * that replacing `src/theme/` with a Theme Builder export, or running
 * `npx uiorg theme <zip>`, restyles the whole app. That rests on wiring no unit
 * test sees:
 *
 * - The entry imports the theme after the baseline and the component styles. A
 *   theme imported too early builds, renders, and loses every declaration it
 *   shares with the baseline, which is all of them.
 * - `index.html` carries the theme's font links and default mode, written by
 *   `uiorg theme sync` between the uiorg:head markers. A committed page that
 *   has drifted from `src/theme/` ships the old fonts.
 * - The icon set is registered and the provider reads `src/theme/icons.ts`, or
 *   every icon renders empty.
 *
 * So, for each starter, three times: once as the repo has it, with every extra
 * on (the superset CI builds); once rendered the way `uiorg create` renders it
 * with none (into `templates/<framework>/.variants/minimal`, gitignored, where
 * Node's resolution walks up to the template's own node_modules); and once with
 * every extra and a pre-made theme (`uiorg theme brutalist`, in
 * `.variants/themed`), the one furthest from the default, since the first two
 * never change the theme:
 *
 * 1. `uiorg theme sync --check`: the page is in step with `src/theme/`.
 * 2. The starter's own `build` script, which type-checks first.
 * 3. The emitted stylesheet: every sheet the entry imports, in order, the
 *    theme's own values among them, and the extras' sheets only where kept.
 * 4. The emitted page: the theme's font links and mode.
 * 5. The bundle, executed in jsdom (in a child process, one per variant, so
 *    two copies of a framework never share a window): the page renders, the
 *    mode toggle's icon draws and the toggle flips the mode, and the table, the
 *    charts and the blocks render only where kept.
 *
 * jsdom and charts-core's test DOM are resolved from packages/charts-core,
 * which declares both, as smoke-table resolves jsdom from its adapter.
 *
 * With `--registry`, run by `pnpm smoke:registry` inside `pnpm local-registry
 * --exec`, it skips the repo copies and does what a user does: `npm create
 * @ui-organized@<version>` against the packages just published there, which
 * installs them, then `npm run build`, then the same checks on what that
 * built. Only this sees the published CLI pin the versions it was released
 * with, and a starter install with nothing from the workspace. Too slow for
 * every PR (it installs eight apps), so release.yml runs it before a publish.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const cli = join(repoRoot, "packages", "cli", "dist", "cli.js");

/** What differs between the four. */
const FRAMEWORKS = {
  react: { page: "index.html", mount: '<div id="root"></div>' },
  // Svelte's and Vue's components import their own CSS too, and the minifier
  // keeps the last copy of a repeated rule, so a component's rules land where
  // the component is first imported: after the entry's stylesheets. They are
  // looked for, but not in the entry's order.
  svelte: { page: "index.html", mount: '<div id="app"></div>', componentCssFollowsImports: true },
  vue: { page: "index.html", mount: '<div id="app"></div>', componentCssFollowsImports: true },
  angular: {
    page: "src/index.html",
    mount: "<app-root></app-root>",
    // The application builder writes dist/<project>/browser/ (see distOf), and
    // keeps the stylesheet beside index.html rather than in assets/.
    assets: ".",
    // Its production build inlines Google Fonts' CSS into the page in place of
    // the <link> (`optimization.fonts`), so either shape is the font arriving.
    inlinesFonts: true,
    sheetsBeforeComponents: [["@angular/cdk/overlay-prebuilt.css", /\.cdk-overlay-pane\b/]],
    sheetsAfterComponents: [
      [
        "@ui-organized/angular/overlay.css",
        /\.cdk-overlay-container\s*\{\s*z-index:\s*var\(--z-index-toast/,
      ],
    ],
  },
};

/** Each extra's stylesheet, by a rule only it contains. */
const EXTRA_SHEETS = {
  table: [/\.data-table__viewport\b/, "the table's stylesheet"],
  charts: [/\.chart__plot\b/, "the charts' stylesheet"],
  blocks: [/\.block-hero--center\b/, "the blocks' stylesheet"],
};

/** The pre-made theme the starters are rebuilt with. */
const THEMED = "brutalist";

const EXPECTED_ROWS = 4;
const EXPECTED_CHARTS = ["Signups and upgrades", "Visits by channel"];
const EXPECTED_HERO = "Pages from UI Organized blocks";
const EXPECTED_FEATURES = 3;

// ── Child: render one built variant ─────────────────────────────────────────
if (process.argv[2] === "--render") {
  const [, , , framework, distDir, extrasArg] = process.argv;
  process.exit(await render(FRAMEWORKS[framework], distDir, extrasArg ? extrasArg.split(",") : []));
}

const registry = process.argv.includes("--registry");
const framework = process.argv.slice(2).find((arg) => !arg.startsWith("--"));

if (registry && !process.env.UIORG_REGISTRY) {
  process.stderr.write(
    `\n✗ --registry installs from a local registry, so it runs inside one:\n` +
      `  pnpm smoke:registry\n\n`,
  );
  process.exit(1);
}
// Every framework, one child each, as `pnpm smoke` runs them.
if (registry && !framework) {
  let failed = 0;
  for (const name of Object.keys(FRAMEWORKS)) {
    const child = spawnSync(
      process.execPath,
      [fileURLToPath(import.meta.url), name, "--registry"],
      {
        stdio: "inherit",
      },
    );
    if (child.status !== 0) failed++;
  }
  process.exit(failed === 0 ? 0 : 1);
}

const config = FRAMEWORKS[framework];
if (!config) {
  process.stderr.write(
    `\n✗ Usage: node scripts/smoke-starters.mjs <${Object.keys(FRAMEWORKS).join("|")}> [--registry]\n\n`,
  );
  process.exit(1);
}

const templateDir = join(repoRoot, "templates", framework);
const templatePackage = `@ui-organized/template-${framework}`;
const manifest = JSON.parse(readFileSync(join(templateDir, "template.json"), "utf8"));
const allExtras = Object.keys(manifest.extras);

let failures = 0;
const check = (name, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}\n`);
  if (!ok) failures++;
};

function fail(message, error) {
  const output = error
    ? `\n\n${error.stderr || ""}${error.stdout || ""}${error.message ?? ""}`
    : "";
  process.stderr.write(`\n✗ ${message}${output}\n`);
  process.exit(1);
}

// `^...`: the starter's dependency closure, the CLI included, but not the
// starter itself, whose build would run `uiorg theme sync` and so rewrite the
// page this gate is about to check. On the registry, local-registry built it.
if (!registry) {
  process.stdout.write(`\nBuilding everything templates/${framework} depends on…\n`);
  try {
    execFileSync("pnpm", ["--filter", `${templatePackage}^...`, "build"], {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
    });
  } catch (error) {
    fail("Could not build the starter's dependencies.", error);
  }
}

/** The theme an app has in `src/theme/`: what its build output must carry. */
function readTheme(dir) {
  const themeDir = join(dir, "src", "theme");
  const themeCss = readFileSync(join(themeDir, "theme.css"), "utf8");
  const defaultMode = /Default mode: (light|dark|system)/.exec(themeCss)?.[1];
  const brandValue = /--color-interactive-primary-default:\s*([^;]+);/.exec(themeCss)?.[1]?.trim();
  const fonts = [
    ...readFileSync(join(themeDir, "fonts.ts"), "utf8").matchAll(
      /family:\s*"([^"]+)"[\s\S]*?href:\s*"([^"]+)"/g,
    ),
  ].map(([, family, href]) => ({ family, href }));
  if (!defaultMode || !brandValue || fonts.length === 0) {
    fail(`${themeDir} isn't a Theme Builder export this gate can read.`);
  }
  return { defaultMode, brandValue, fonts };
}
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function syncCheck(dir, label) {
  const result = spawnSync(process.execPath, [cli, "theme", "sync", "--check", "--cwd", dir], {
    encoding: "utf8",
  });
  check(
    `${label}: ${config.page} is in step with src/theme/`,
    result.status === 0,
    result.status === 0
      ? ""
      : `${(result.stderr || result.stdout).trim()} Run \`pnpm --dir templates/${framework} exec uiorg theme sync\`.`,
  );
}

/** Where the build writes: Angular's is named after the project, which `create` renames. */
function distOf(dir) {
  if (framework !== "angular") return join(dir, "dist");
  const [project] = Object.keys(
    JSON.parse(readFileSync(join(dir, "angular.json"), "utf8")).projects,
  );
  return join(dir, "dist", project, "browser");
}

function verifyBuild(dir, label, extras) {
  const { defaultMode, brandValue, fonts } = readTheme(dir);
  const distDir = distOf(dir);
  const htmlPath = join(distDir, "index.html");
  if (!existsSync(htmlPath)) {
    check(`${label}: the build emits index.html`, false);
    return null;
  }
  const html = readFileSync(htmlPath, "utf8");

  // ── The stylesheet ──
  const assetsDir = join(distDir, config.assets ?? "assets");
  const cssFiles = readdirSync(assetsDir).filter((file) => file.endsWith(".css"));
  const css = cssFiles.map((file) => readFileSync(join(assetsDir, file), "utf8")).join("\n");
  const jsBytes = readdirSync(assetsDir)
    .filter((file) => file.endsWith(".js"))
    .reduce((sum, file) => sum + readFileSync(join(assetsDir, file)).length, 0);

  const components = ["the component styles", /\.btn--primary\b/];
  const sheets = [
    ["@ui-organized/tokens/variables.css", /--control-height-md:/],
    ...(config.sheetsBeforeComponents ?? []),
    ...(config.componentCssFollowsImports ? [] : [components]),
    ...(config.sheetsAfterComponents ?? []),
    ...extras.map((extra) => [EXTRA_SHEETS[extra][1], EXTRA_SHEETS[extra][0]]),
    [
      "src/theme/theme.css",
      new RegExp(`--color-interactive-primary-default:\\s*${escape(brandValue)}`, "i"),
    ],
    ["the starter's own stylesheet", /\.site-header\s*\{/],
  ];
  const found = sheets.map(([sheet, probe]) => [sheet, probe.exec(css)?.index ?? -1]);
  const missing = found.filter(([, at]) => at === -1).map(([sheet]) => sheet);
  if (config.componentCssFollowsImports && !components[1].test(css)) missing.push(components[0]);
  check(
    `${label}: every stylesheet arrives`,
    missing.length === 0,
    missing.length ? `missing: ${missing.join(", ")}` : `${found.length} sheets`,
  );
  const early = found.filter(([, at], i) => i > 0 && at !== -1 && at < found[i - 1][1]);
  check(
    `${label}: in order, the theme after the baseline it overrides`,
    missing.length === 0 && early.length === 0,
    early.length ? `${early.map(([sheet]) => sheet).join(", ")} arrived too early` : "",
  );
  const leaked = allExtras
    .filter((extra) => !extras.includes(extra))
    .filter((extra) => EXTRA_SHEETS[extra][0].test(css));
  check(
    `${label}: no stylesheet for an extra it left out`,
    leaked.length === 0,
    leaked.length ? leaked.join(", ") : "",
  );

  // ── The page ──
  const htmlTag = /<html\b[^>]*>/.exec(html)?.[0] ?? "";
  const mode = /\sdata-theme="([^"]+)"/.exec(htmlTag)?.[1];
  check(
    `${label}: <html> carries the theme's default mode`,
    defaultMode === "system" ? mode === undefined : mode === defaultMode,
    `theme: ${defaultMode}, page: ${mode ?? "none"}`,
  );
  const unloaded = fonts.filter(
    ({ family, href }) =>
      !html.includes(`href="${href}"`) &&
      !(config.inlinesFonts && new RegExp(`font-family:\\s*'${escape(family)}'`).test(html)),
  );
  check(
    `${label}: the theme's fonts load from the page`,
    unloaded.length === 0,
    unloaded.length
      ? `no link for ${unloaded.map((font) => font.family).join(", ")}`
      : fonts.map((font) => font.family).join(", "),
  );

  process.stdout.write(
    `  · ${label}: ${(jsBytes / 1024).toFixed(0)} KB of JS, ${(css.length / 1024).toFixed(0)} KB of CSS\n`,
  );
  return distDir;
}

/** The script `npm run build` would run, with the template's binaries on PATH as npm puts them. */
function buildVariant(dir, label, pkg) {
  try {
    const bin = join(templateDir, "node_modules", ".bin");
    execFileSync("sh", ["-c", pkg.scripts.build], {
      cwd: dir,
      env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` },
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
    });
    check(`${label}: builds, type-checking first`, true);
  } catch (error) {
    fail(`The ${label} ${framework} starter does not build.`, error);
  }
}

function renderIn(distDir, label, extras) {
  process.stdout.write(`  ${label}, executed:\n`);
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(import.meta.url), "--render", framework, distDir, extras.join(",")],
    { encoding: "utf8" },
  );
  process.stdout.write(result.stdout.replace(/\n$/, "").replace(/^/gm, "  ") + "\n");
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) failures++;
}

if (registry) await registryRun();

// ── The starter as the repo has it, every extra on ──
process.stdout.write(`\ntemplates/${framework}, with ${allExtras.join(" and ")}:\n`);
syncCheck(templateDir, "full");
try {
  execFileSync("pnpm", ["--filter", templatePackage, "build"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
  check("full: builds, type-checking first", true);
} catch (error) {
  fail(`templates/${framework} does not build.`, error);
}
const fullDist = verifyBuild(templateDir, "full", allExtras);
if (fullDist) renderIn(fullDist, "full", allExtras);

// ── The starter as `uiorg create` renders it with no extras ──
process.stdout.write(
  `\nThe minimal ${framework} starter, rendered as \`uiorg create\` renders it:\n`,
);
const variantDir = join(templateDir, ".variants", "minimal");
rmSync(variantDir, { recursive: true, force: true });
const { renderTemplate } = await import(
  pathToFileURL(join(repoRoot, "packages", "cli", "dist", "index.js")).href
);
const written = renderTemplate(templateDir, variantDir, { with: [] });
const variantPkg = JSON.parse(readFileSync(join(variantDir, "package.json"), "utf8"));
const leftDeps = Object.keys({ ...variantPkg.dependencies, ...variantPkg.devDependencies }).filter(
  (name) => allExtras.some((extra) => manifest.extras[extra].dependencies?.includes(name)),
);
check(
  "minimal: no extra's package in package.json",
  leftDeps.length === 0,
  leftDeps.length ? leftDeps.join(", ") : `${written.length} files`,
);
syncCheck(variantDir, "minimal");
buildVariant(variantDir, "minimal", variantPkg);
const minimalDist = verifyBuild(variantDir, "minimal", []);
if (minimalDist) renderIn(minimalDist, "minimal", []);

// ── The starter on a pre-made theme ──
process.stdout.write(`\nThe ${framework} starter after \`uiorg theme ${THEMED}\`:\n`);
const themedDir = join(templateDir, ".variants", "themed");
rmSync(themedDir, { recursive: true, force: true });
renderTemplate(templateDir, themedDir, { with: allExtras });
const starterTheme = readTheme(themedDir);
// --force only waives the clean-tree rule, which the repo's own checkout trips.
const applied = spawnSync(
  process.execPath,
  [cli, "theme", THEMED, "--cwd", themedDir, "--offline", "--force"],
  { encoding: "utf8" },
);
check(
  "themed: applies, covering every token the library, table, charts and blocks read",
  applied.status === 0 && readTheme(themedDir).brandValue !== starterTheme.brandValue,
  applied.status === 0 ? "" : (applied.stderr || applied.stdout).trim(),
);
syncCheck(themedDir, "themed");
buildVariant(
  themedDir,
  "themed",
  JSON.parse(readFileSync(join(themedDir, "package.json"), "utf8")),
);
const themedDist = verifyBuild(themedDir, "themed", allExtras);
if (themedDist) renderIn(themedDist, "themed", allExtras);

process.stdout.write(
  failures === 0
    ? `\n✓ ${framework} starter smoke passed\n\n`
    : `\n✗ ${framework} starter smoke failed — ${failures} check(s)\n\n`,
);
process.exit(failures === 0 ? 0 : 1);

// ── Through `npm create`, from the local registry ───────────────────────────

async function registryRun() {
  const versionOf = (dir) => JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version;
  const createVersion = versionOf(join(repoRoot, "packages", "create"));
  const published = new Map();
  for (const group of ["packages", "packs"]) {
    for (const dir of readdirSync(join(repoRoot, group))) {
      const manifestPath = join(repoRoot, group, dir, "package.json");
      if (!existsSync(manifestPath)) continue;
      const { name, version } = JSON.parse(readFileSync(manifestPath, "utf8"));
      published.set(name, version);
    }
  }
  // Outside the home directory: a stray ~/node_modules would shadow the install.
  const work = mkdtempSync(join(tmpdir(), `uiorg-starter-${framework}-`));
  // A cache of its own. npm create runs the package through npx, whose cache
  // (~/.npm/_npx) is keyed by the spec: a rehearsal at a version an earlier one
  // already installed reuses that install, and tests the earlier build's CLI.
  const cache = join(work, ".npm-cache");
  const run = (command, args, cwd, what) => {
    try {
      execFileSync(command, args, {
        cwd,
        // No prompt for npm exec's "Ok to proceed?".
        env: { ...process.env, npm_config_yes: "true", npm_config_cache: cache },
        stdio: ["ignore", "pipe", "pipe"],
        encoding: "utf8",
      });
    } catch (error) {
      rmSync(work, { recursive: true, force: true });
      fail(what, error);
    }
  };

  for (const [label, extras] of [
    ["full", allExtras],
    ["minimal", []],
  ]) {
    const name = `${label}-app`;
    const dir = join(work, name);
    const extrasArgs = extras.length ? ["--with", extras.join(",")] : [];
    process.stdout.write(
      `\n\`npm create @ui-organized@${createVersion}\` ${framework}, ${label}:\n`,
    );
    run(
      "npm",
      [
        "create",
        `@ui-organized@${createVersion}`,
        name,
        "--",
        "--framework",
        framework,
        ...extrasArgs,
        "--yes",
      ],
      work,
      `npm create @ui-organized couldn't make the ${label} ${framework} app.`,
    );
    check(`${label}: npm create writes it and installs it`, existsSync(join(dir, "node_modules")));

    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const ours = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((dep) =>
      dep.startsWith("@ui-organized/"),
    );
    const stale = ours.filter((dep) => {
      const installed = join(dir, "node_modules", dep);
      return !existsSync(installed) || versionOf(installed) !== published.get(dep);
    });
    check(
      `${label}: installs the versions just published`,
      ours.length > 0 && stale.length === 0,
      stale.length
        ? stale.join(", ")
        : ours.map((dep) => dep.replace("@ui-organized/", "")).join(", "),
    );

    run(
      "npm",
      ["run", "build"],
      dir,
      `The ${label} ${framework} app from npm create does not build.`,
    );
    check(`${label}: \`npm run build\` builds it, type-checking first`, true);
    const dist = verifyBuild(dir, label, extras);
    if (dist) renderIn(dist, label, extras);
  }

  rmSync(work, { recursive: true, force: true });
  process.stdout.write(
    failures === 0
      ? `\n✓ ${framework} starter, from the registry, passed\n\n`
      : `\n✗ ${framework} starter, from the registry, failed — ${failures} check(s)\n\n`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

// ── The render ──────────────────────────────────────────────────────────────

async function render(config, distDir, extras) {
  let failed = 0;
  const check = (name, ok, detail = "") => {
    process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}\n`);
    if (!ok) failed++;
  };
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const html = readFileSync(join(distDir, "index.html"), "utf8");
  const entry = /<script[^>]+src="([^"]+\.js)"/.exec(html)?.[1];
  if (!entry) {
    check("the built page has a module script", false);
    return 1;
  }

  const require = createRequire(join(repoRoot, "packages", "charts-core", "package.json"));
  const { JSDOM } = await import(pathToFileURL(require.resolve("jsdom")).href);
  const { installChartTestDom } = await import(
    pathToFileURL(require.resolve("@ui-organized/charts-core/testing")).href
  );

  // The built page itself, scripts aside, so <html> carries what sync wrote.
  const dom = new JSDOM(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, ""), {
    url: "http://localhost/",
    pretendToBeVisual: true,
  });
  const doc = dom.window.document;
  if (!doc.body.innerHTML.includes(config.mount.slice(0, config.mount.indexOf(">") + 1))) {
    doc.body.innerHTML = config.mount;
  }
  const defineGlobal = (key, value) =>
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  defineGlobal("window", dom.window);
  defineGlobal("document", doc);
  for (const key of Object.getOwnPropertyNames(dom.window)) {
    if (key in globalThis) continue;
    const value = dom.window[key];
    if (typeof value === "function" || (value && typeof value === "object"))
      defineGlobal(key, value);
  }
  defineGlobal("navigator", dom.window.navigator);
  defineGlobal("requestAnimationFrame", (cb) => setTimeout(() => cb(Date.now()), 0));
  defineGlobal("cancelAnimationFrame", clearTimeout);
  defineGlobal("localStorage", dom.window.localStorage);
  installChartTestDom(dom.window);
  Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return this.classList.contains("chart__plot") ? 640 : 0;
    },
  });
  defineGlobal("ResizeObserver", dom.window.ResizeObserver);
  defineGlobal("matchMedia", dom.window.matchMedia);

  const noise = [];
  console.warn = (...args) => noise.push(args.join(" "));
  console.error = (...args) => noise.push(args.join(" "));

  try {
    await import(pathToFileURL(join(distDir, entry.replace(/^\//, ""))).href);
    await wait(150);

    const root = doc.documentElement;
    const startMode = root.getAttribute("data-theme");
    const header = doc.querySelector("header");
    check("the page renders", Boolean(header?.textContent?.includes("My app")));

    const toggle = doc.querySelector('header button[aria-label^="Switch to"]');
    check(
      "the mode toggle's icon draws",
      Boolean(toggle?.querySelector("svg")),
      toggle ? "" : "no toggle in the header",
    );
    toggle?.click();
    await wait(100);
    const flipped = root.getAttribute("data-theme");
    const relabelled = doc.querySelector('header button[aria-label^="Switch to"]');
    check(
      "and flips the mode",
      Boolean(flipped) &&
        flipped !== startMode &&
        relabelled?.getAttribute("aria-label") ===
          `Switch to ${flipped === "dark" ? "light" : "dark"} mode` &&
        Boolean(relabelled?.querySelector("svg")),
      `${startMode ?? "none"} → ${flipped ?? "none"}, ${relabelled?.getAttribute("aria-label")}`,
    );

    const save = [...doc.querySelectorAll("button")].find(
      (el) => el.textContent?.trim() === "Save",
    );
    check(
      "the Card renders its Input and primary Button",
      Boolean(doc.querySelector('input[placeholder="you@example.com"]')) &&
        Boolean(save?.classList.contains("btn--primary")),
    );

    // Each chart carries a table of its own data (its Table view), so the data
    // table is found by its caption, not as the page's only table.
    const projects = [...doc.querySelectorAll("table")].find(
      (table) => table.querySelector("caption")?.textContent?.trim() === "Projects",
    );
    if (extras.includes("table")) {
      const rows = projects?.querySelectorAll("tbody tr").length ?? 0;
      check(
        "the table renders every row",
        rows === EXPECTED_ROWS,
        projects ? `${rows} of ${EXPECTED_ROWS}` : "no table captioned Projects",
      );
    } else {
      check("no data table", !projects && !doc.querySelector(".data-table"));
    }

    const charts = [...doc.querySelectorAll("figure.chart")].map((figure) =>
      figure.querySelector("figcaption .chart__label")?.textContent?.trim(),
    );
    if (extras.includes("charts")) {
      check(
        "both charts render as named figures",
        EXPECTED_CHARTS.every((label) => charts.includes(label)),
        charts.join(", ") || "none",
      );
    } else {
      check("no charts", charts.length === 0);
    }

    const hero = doc.querySelector(".block-hero");
    const features = doc.querySelectorAll(".block-feature-grid .block-feature__title").length;
    if (extras.includes("blocks")) {
      check(
        "the Hero and FeatureGrid render",
        hero?.querySelector(".block-hero__title")?.textContent?.trim() === EXPECTED_HERO &&
          features === EXPECTED_FEATURES,
        `${hero ? "hero" : "no hero"}, ${features} of ${EXPECTED_FEATURES} features`,
      );
    } else {
      check("no blocks", !hero && !doc.querySelector(".block-feature-grid"));
    }
  } catch (error) {
    process.stdout.write(`  ✗ the built bundle threw when executed\n${error.stack}\n`);
    return 1;
  }

  if (noise.length) {
    process.stdout.write(`  Console output while rendering:\n`);
    for (const line of noise) process.stdout.write(`    ${line.split("\n")[0]}\n`);
  }
  return failed === 0 ? 0 : 1;
}
