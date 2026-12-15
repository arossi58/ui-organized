#!/usr/bin/env node
/**
 * Release gate for the charts: does a chart survive a **production** build, with
 * its stylesheet, and without Unovis' map, graph and 3D code coming along?
 *
 * Usage: `node scripts/smoke-charts.mjs <framework> [core|all]`: one entry per
 * adapter in FRAMEWORKS, and which of its two apps to build.
 *
 * - `core` (the default) is the documented setup with a few charts. Its budget
 *   is frozen: it is the tripwire that says a chart added elsewhere, or a heavy
 *   dependency, reached a page that does not use it.
 * - `all` renders every chart, so it is where each new chart is checked. Its
 *   budget grows with the charts, set each time from the measured size plus
 *   about 15%.
 *
 * What each app must draw is in `smoke-charts.expect.mjs`, one list for all
 * four libraries.
 *
 * ── What only a build can break ─────────────────────────────────────────────
 *
 * 1. **The stylesheet.** `@ui-organized/<fw>-charts/styles` resolves through
 *    the adapter's `exports` map to charts-core's dist. That indirection can
 *    resolve to an empty file without an error, and an unstyled chart draws its
 *    marks in Unovis' own palette, ignoring every theme.
 *
 * 2. **The bundle's weight.** `@unovis/ts` ships its leaflet and maplibre map
 *    components, a three.js renderer and the elk graph layout beside the charts.
 *    Reached through a barrel or a framework wrapper, they arrive in every
 *    consumer's build: as dead code, as a 485 KB `maplibre-gl-worker` asset
 *    emitted from `new URL(…, import.meta.url)`, or, with the Angular wrapper,
 *    as megabytes of lazy chunks (CHARTS.md). charts-core reaches Unovis through
 *    deep entry points only, and this is the check that the build agrees.
 *
 * So: build `examples/<fw>-charts-smoke` with its dependency closure, read the
 * emitted CSS and JS, then execute the bundle in jsdom with charts-core's test
 * polyfills and count what it drew.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { EXPECT } from "./smoke-charts.expect.mjs";

const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

/**
 * Each app is built by its own script into its own directory. `budgetKb` is
 * the gzip size of all emitted JS, framework runtime included, plus about 15%.
 * It is not a target: it is the tripwire that says a heavy dependency came
 * back. The core budgets were measured when the gate was written and stay as
 * they are. The `all` budgets were 124, 101, 107 and 138 KB with C1's five
 * charts; a chart that grows one past its budget sets it again in its own PR
 * (ScatterChart: React 144, Svelte 120 and Vue 126 KB; DotChart: Angular
 * 160 KB; MapChart, with the world's countries: React 242, Svelte 216, Vue
 * 223 and Angular 259 KB). With all 26 charts, the world map among them, they
 * measured React 281, Svelte 259, Vue 265 and Angular 299 KB, so the
 * budgets are 324, 298, 305 and 344 KB.
 */
const FRAMEWORKS = {
  react: {
    example: "charts-smoke",
    pkg: "packages/react-charts",
    adapterDist: "dist/index.mjs",
    builds: {
      core: { script: "build", dist: "dist", budgetKb: 144 },
      all: { script: "build:all", dist: "dist/all", budgetKb: 324 },
    },
  },
  svelte: {
    example: "svelte-charts-smoke",
    pkg: "packages/svelte-charts",
    adapterDist: "dist/index.js",
    builds: {
      core: { script: "build", dist: "dist", budgetKb: 114 },
      all: { script: "build:all", dist: "dist/all", budgetKb: 298 },
    },
  },
  vue: {
    example: "vue-charts-smoke",
    pkg: "packages/vue-charts",
    adapterDist: "dist/index.js",
    builds: {
      core: { script: "build", dist: "dist", budgetKb: 121 },
      all: { script: "build:all", dist: "dist/all", budgetKb: 305 },
    },
  },
  angular: {
    example: "angular-charts-smoke",
    pkg: "packages/angular-charts",
    adapterDist: "dist/fesm2022/ui-organized-angular-charts.mjs",
    // `ng build` (the application builder) writes the browser bundle under
    // <outputPath>/browser and keeps its JS and CSS beside index.html.
    builds: {
      core: {
        script: "build",
        dist: "dist/angular-charts-smoke/browser",
        assets: ".",
        budgetKb: 155,
      },
      all: {
        script: "build:all",
        dist: "dist/angular-charts-smoke-all/browser",
        assets: ".",
        budgetKb: 344,
      },
    },
  },
};

const framework = process.argv[2];
const mode = process.argv[3] ?? "core";
const config = FRAMEWORKS[framework];
const build = config?.builds[mode];
if (!config || !build) {
  process.stderr.write(
    `\n✗ Usage: node scripts/smoke-charts.mjs <${Object.keys(FRAMEWORKS).join("|")}> [core|all]\n\n`,
  );
  process.exit(1);
}
const expected = EXPECT[mode];
const exampleDir = join(repoRoot, "examples", config.example);
const distDir = join(exampleDir, build.dist);
const assetsDir = join(distDir, build.assets ?? "assets");

let failures = 0;
const check = (name, ok, detail = "") => {
  process.stdout.write(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}\n`);
  if (!ok) failures++;
};

process.stdout.write(
  `\nBuilding examples/${config.example} (${mode}) and everything it depends on…\n`,
);
try {
  // Its dependencies first (`^...` leaves the app itself out), then the app
  // with this mode's own script.
  const pnpm = (args) =>
    execFileSync("pnpm", args, {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
    });
  pnpm(["--filter", `@ui-organized/example-${config.example}^...`, "build"]);
  pnpm(["--filter", `@ui-organized/example-${config.example}`, build.script]);
} catch (error) {
  process.stderr.write(
    `\n✗ Could not build the example app or its dependencies.\n\n${error.stderr || error.stdout || error.message}\n`,
  );
  process.exit(1);
}

check("the adapter built", existsSync(join(repoRoot, config.pkg, config.adapterDist)));
check("the example app builds", existsSync(join(distDir, "index.html")));

// ── The stylesheet ───────────────────────────────────────────────────────────
const files = existsSync(assetsDir) ? readdirSync(assetsDir) : [];
const css = files
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(join(assetsDir, f), "utf8"))
  .join("\n");
check(
  "the charts' own rules are in the stylesheet",
  css.includes(".chart__legend") && css.includes(".chart__table"),
);
check(
  "and Unovis is themed from the tokens",
  /--vis-color0:\s*var\(--color-chart-1\)/.test(css) && css.includes("var(--color-chart-grid)"),
  "vis.css maps every --vis-* variable to a semantic token",
);

// ── The bundle ───────────────────────────────────────────────────────────────
const jsFiles = files.filter((f) => f.endsWith(".js"));
const js = jsFiles.map((f) => readFileSync(join(assetsDir, f), "utf8"));
// Strings only those dependencies contain. Each was confirmed present in a build
// that imports the Unovis root barrel, so a miss here means "absent", not "renamed".
const MARKERS = ["leaflet", "maplibre", "WebGLRenderer", "elk.bundled"];
const leaked = MARKERS.filter((m) => js.some((source) => source.includes(m)));
check(
  "no map, 3D or graph-layout code in the bundle",
  leaked.length === 0,
  leaked.length ? `found: ${leaked.join(", ")}` : "",
);
const workers = files.filter((f) => /worker/i.test(f));
check("no orphan worker asset is emitted", workers.length === 0, workers.join(", "));
// What the page loads: the entry, and the chunks it imports statically (the
// Angular builder moves its runtime helpers into one, and esbuild puts what
// the page and the zoom chunk share in one). Any other JS file is a chunk the
// build split off a dynamic import, how `@unovis/angular` ships its map and
// graph code, and fails. Two are expected, each loaded only when a chart
// asks for it and each left out of the budget, which weighs what the page
// loads:
// - the chart download: every adapter's Download buttons (`exportable`)
//   import `@ui-organized/charts-core/download` on click. It is told by an
//   error message only that module has.
// - brush and zoom: the charts import `@ui-organized/charts-core/zoom` only
//   when a chart turns `zoom` on (CHARTS.md, "Brush and zoom"). Unovis' Brush
//   is in it, and only in it, so its style label marks it.
const html = readFileSync(join(distDir, "index.html"), "utf8");
const entry = /<script[^>]+src="([^"]+\.js)"/.exec(html)?.[1];
const eager = new Set();
const reach = (file) => {
  if (eager.has(file) || !jsFiles.includes(file)) return;
  eager.add(file);
  const source = readFileSync(join(assetsDir, file), "utf8");
  for (const [, to] of source.matchAll(/(?:from|import)\s*["']\.\/([^"']+\.js)["']/g)) reach(to);
};
if (entry) reach(entry.split("/").pop());
const lazy = jsFiles.filter((f) => !eager.has(f));
const marked = (marker) =>
  lazy.filter((f) => readFileSync(join(assetsDir, f), "utf8").includes(marker));
const download = marked("chartToPng: ");
const zoom = marked("brush-component");
check(
  "and no lazy chunks but the chart download and brush and zoom",
  download.length <= 1 &&
    zoom.length <= 1 &&
    lazy.every((f) => download.includes(f) !== zoom.includes(f)),
  lazy.join(", "),
);
const gzip = (list) =>
  list.reduce((sum, f) => sum + gzipSync(readFileSync(join(assetsDir, f))).length, 0);
const gzipKb = Math.round(gzip([...eager]) / 1024);
const later = [
  download.length && `${(gzip(download) / 1024).toFixed(1)} KB loaded on download`,
  zoom.length && `${(gzip(zoom) / 1024).toFixed(1)} KB by a zooming chart`,
].filter(Boolean);
check(
  `the bundle stays inside its budget`,
  gzipKb <= build.budgetKb,
  `${gzipKb} KB gzip of ${build.budgetKb} KB${later.length ? `; ${later.join(", ")}` : ""}`,
);

// ── The markup ───────────────────────────────────────────────────────────────
if (!entry) {
  process.stderr.write("\n✗ No module script found in the built index.html.\n\n");
  process.exit(1);
}
// Resolved from the calling package, as smoke-table does: jsdom and charts-core
// are the adapter's dependencies, not the repo root's.
const require = createRequire(join(process.cwd(), "package.json"));
const { JSDOM } = await import(pathToFileURL(require.resolve("jsdom")).href);
const { installChartTestDom } = await import(
  pathToFileURL(require.resolve("@ui-organized/charts-core/testing")).href
);

const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ""), {
  url: "http://localhost/",
  pretendToBeVisual: true,
});
const defineGlobal = (key, value) =>
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
defineGlobal("window", dom.window);
defineGlobal("document", dom.window.document);
for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (key in globalThis) continue;
  const value = dom.window[key];
  if (typeof value === "function" || (value && typeof value === "object")) defineGlobal(key, value);
}
defineGlobal("navigator", dom.window.navigator);
defineGlobal("requestAnimationFrame", (cb) => setTimeout(() => cb(Date.now()), 0));
defineGlobal("cancelAnimationFrame", clearTimeout);
installChartTestDom(dom.window);
// jsdom lays nothing out, so every box is 0px wide, and a plot laid out in no
// width draws marks that never fit: a scatter leaves out each point beyond its
// plot's edge, as Unovis culls off-screen points. Each plot gets a width, as
// in charts-core's tests; nothing here measures what it is.
Object.defineProperty(dom.window.HTMLElement.prototype, "clientWidth", {
  configurable: true,
  get() {
    return this.classList.contains("chart__plot") ? 640 : 0;
  },
});
defineGlobal("ResizeObserver", dom.window.ResizeObserver);
defineGlobal("matchMedia", dom.window.matchMedia);

const noise = [];
const realWarn = console.warn;
const realError = console.error;
console.warn = (...args) => noise.push(args.join(" "));
console.error = (...args) => noise.push(args.join(" "));
try {
  await import(pathToFileURL(join(distDir, entry.replace(/^\//, ""))).href);
  const doc = dom.window.document;
  const labelOf = (figure) => figure.querySelector("figcaption .chart__label")?.textContent?.trim();
  // Each chart draws a frame or more after it mounts. A page of every chart
  // on a busy CI runner can take seconds to finish, where one of three takes
  // milliseconds, so wait until each expected count is met, or the deadline
  // passes and the checks below report what was drawn by then.
  const drawn = () => {
    const all = [...doc.querySelectorAll("figure.chart")];
    if (all.length !== expected.figures.length) return false;
    return expected.figures.every((want) => {
      const figure = all.find((f) => labelOf(f) === want.label);
      return (
        figure && want.checks.every((c) => figure.querySelectorAll(c.selector).length === c.count)
      );
    });
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  await sleep(200);
  for (const deadline = Date.now() + 15_000; !drawn() && Date.now() < deadline; ) await sleep(50);
  const figures = [...doc.querySelectorAll("figure.chart")];
  check(
    "every chart renders as a named figure",
    figures.length === expected.figures.length && figures.every(labelOf),
    `${figures.length} of ${expected.figures.length}`,
  );
  for (const want of expected.figures) {
    const figure = figures.find((f) => labelOf(f) === want.label);
    if (!figure) {
      check(`"${want.label}" renders`, false, "no figure has that label");
      continue;
    }
    for (const { name, selector, count } of want.checks) {
      const found = figure.querySelectorAll(selector).length;
      check(`${want.label}: ${name}`, found === count, `${found} of ${count}`);
    }
  }
  for (const { name, selector, attribute, matches } of expected.images) {
    const value = doc.querySelector(selector)?.getAttribute(attribute) ?? "";
    check(name, matches.test(value), value || `no ${selector}`);
  }
} catch (error) {
  console.warn = realWarn;
  console.error = realError;
  process.stderr.write(`\n✗ The built bundle threw when executed.\n\n${error.stack}\n`);
  process.exit(1);
} finally {
  console.warn = realWarn;
  console.error = realError;
}
if (noise.length) {
  process.stdout.write(`\n  Console output while rendering:\n`);
  for (const line of noise) process.stdout.write(`    ${line.split("\n")[0]}\n`);
}
check("the console stayed quiet", noise.length === 0);

process.stdout.write(
  failures === 0
    ? `\n✓ ${framework} charts smoke passed\n\n`
    : `\n✗ ${framework} charts smoke failed — ${failures} check(s)\n\n`,
);
process.exit(failures === 0 ? 0 : 1);
