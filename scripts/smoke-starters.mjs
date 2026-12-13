#!/usr/bin/env node
/**
 * Release gate for the starters: does each one build, and does a theme change
 * really need nothing outside `src/theme/`?
 *
 * Usage: `node scripts/smoke-starters.mjs <react|svelte|vue|angular>`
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
 * So, for each starter, twice: once as the repo has it, with every extra on
 * (the superset CI builds), and once rendered the way `uiorg create` renders
 * it with none (into `templates/<framework>/.variants/minimal`, gitignored,
 * where Node's resolution walks up to the template's own node_modules):
 *
 * 1. `uiorg theme sync --check`: the page is in step with `src/theme/`.
 * 2. The starter's own `build` script, which type-checks first.
 * 3. The emitted stylesheet: every sheet the entry imports, in order, the
 *    theme's own values among them, and the extras' sheets only where kept.
 * 4. The emitted page: the theme's font links and mode.
 * 5. The bundle, executed in jsdom (in a child process, one per variant, so
 *    two copies of a framework never share a window): the page renders, the
 *    mode toggle's icon draws and the toggle flips the mode, and the table and
 *    charts render only where kept.
 *
 * jsdom and charts-core's test DOM are resolved from packages/charts-core,
 * which declares both, as smoke-table resolves jsdom from its adapter.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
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
    // The application builder writes one directory per project, and keeps the
    // stylesheet beside index.html rather than in assets/.
    dist: "dist/app/browser",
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
};

const EXPECTED_ROWS = 4;
const EXPECTED_CHARTS = ["Signups and upgrades", "Visits by channel"];

// ── Child: render one built variant ─────────────────────────────────────────
if (process.argv[2] === "--render") {
  const [, , , framework, distDir, extrasArg] = process.argv;
  process.exit(await render(FRAMEWORKS[framework], distDir, extrasArg ? extrasArg.split(",") : []));
}

const framework = process.argv[2];
const config = FRAMEWORKS[framework];
if (!config) {
  process.stderr.write(
    `\n✗ Usage: node scripts/smoke-starters.mjs <${Object.keys(FRAMEWORKS).join("|")}>\n\n`,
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

process.stdout.write(`\nBuilding everything templates/${framework} depends on…\n`);
// `^...`: the starter's dependency closure, the CLI included, but not the
// starter itself, whose build would run `uiorg theme sync` and so rewrite the
// page this gate is about to check.
try {
  execFileSync("pnpm", ["--filter", `${templatePackage}^...`, "build"], {
    cwd: repoRoot,
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
} catch (error) {
  fail("Could not build the starter's dependencies.", error);
}

/** The theme as the starter ships it: what its build output must carry. */
const themeDir = join(templateDir, "src", "theme");
const themeCss = readFileSync(join(themeDir, "theme.css"), "utf8");
const defaultMode = /Default mode: (light|dark|system)/.exec(themeCss)?.[1];
const brandValue = /--color-interactive-primary-default:\s*([^;]+);/.exec(themeCss)?.[1]?.trim();
const fonts = [
  ...readFileSync(join(themeDir, "fonts.ts"), "utf8").matchAll(
    /family:\s*"([^"]+)"[\s\S]*?href:\s*"([^"]+)"/g,
  ),
].map(([, family, href]) => ({ family, href }));
if (!defaultMode || !brandValue || fonts.length === 0) {
  fail(`templates/${framework}/src/theme/ isn't a Theme Builder export this gate can read.`);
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

function verifyBuild(dir, label, extras) {
  const distDir = join(dir, config.dist ?? "dist");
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
try {
  // The script `npm run build` would run, with the template's binaries on PATH
  // as npm puts a project's own on it.
  const bin = join(templateDir, "node_modules", ".bin");
  execFileSync("sh", ["-c", variantPkg.scripts.build], {
    cwd: variantDir,
    env: { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}` },
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
  });
  check("minimal: builds, type-checking first", true);
} catch (error) {
  fail(`The minimal ${framework} starter does not build.`, error);
}
const minimalDist = verifyBuild(variantDir, "minimal", []);
if (minimalDist) renderIn(minimalDist, "minimal", []);

process.stdout.write(
  failures === 0
    ? `\n✓ ${framework} starter smoke passed\n\n`
    : `\n✗ ${framework} starter smoke failed — ${failures} check(s)\n\n`,
);
process.exit(failures === 0 ? 0 : 1);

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
