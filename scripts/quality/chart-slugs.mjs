/**
 * Which component pages a change to the charts can reach, for affected.mjs.
 *
 * The chart pages are read from the story files rather than listed: every
 * story file that imports `@ui-organized/react-charts` is a page some chart
 * appears on, whether it is that chart's own (LineChart) or another
 * component's (Stat's stories put a Sparkline in its chart slot). A new chart
 * joins the set by having stories, which it must have anyway. lint.mjs holds
 * the derivation to react-charts' exports, so a chart with no stories, or an
 * import this cannot read, fails lint instead of narrowing CI to nothing.
 *
 * Most of the chart family is shared: charts-core draws every chart, and each
 * adapter's frame and plot hook serve them all, so a change there reaches
 * every chart page. A file that belongs to one kind is narrower. It reaches
 * that chart's page and every page that imports the chart:
 *
 *   packages/charts-core/src/renderers/donut.ts        → donut-chart
 *   packages/charts-core/src/models/sparkline.ts       → sparkline, stat
 *   packages/react-charts/src/components/LineChart/…   → line-chart
 *   packages/angular-charts/src/lib/donut-chart.ts     → donut-chart
 *
 * A per-kind file whose name is no chart's page (`renderers/xy.ts`, which
 * draws three, or Angular's `chart-base.ts`) reaches every chart page, which
 * is always a safe answer.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { kebab } from "./slug.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const STORIES = resolve(root, "apps/storybook/src/stories");

/** `import { A, B as C, type D } from "@ui-organized/react-charts"`: A, B and D. */
const CHARTS_IMPORT =
  /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']@ui-organized\/react-charts["']/g;

/**
 * Every story file that imports a chart, as its page's slug and the chart
 * components it imports.
 */
export function chartStories(dir = STORIES) {
  const pages = new Map();
  for (const file of readdirSync(dir)) {
    const match = /^([^.]+)\.stories\.tsx?$/.exec(file);
    if (!match) continue;
    const source = readFileSync(resolve(dir, file), "utf8");
    const names = new Set();
    for (const [, list] of source.matchAll(CHARTS_IMPORT)) {
      for (const part of list.split(",")) {
        const name = part
          .replace(/^\s*type\s+/, "")
          .split(/\s+as\s+/)[0]
          .trim();
        if (name) names.add(name);
      }
    }
    if (names.size) pages.set(kebab(match[1]), names);
  }
  return pages;
}

/** Files that belong to one kind of chart. The group is that kind's name, in its layout's spelling. */
const PER_KIND = [
  /^packages\/charts-core\/src\/(?:renderers|models)\/([^/.]+)\.ts$/,
  /^packages\/react-charts\/src\/components\/([^/]+)\//,
  /^packages\/svelte-charts\/src\/lib\/components\/([^/]+)\//,
  /^packages\/vue-charts\/src\/components\/([^/]+)\//,
  /^packages\/angular-charts\/src\/lib\/([^/.]+)\.ts$/,
];

const pascal = (slug) =>
  slug
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join("");

let cached;

/** The chart pages a change to `file`, a path in the chart family, can reach. */
export function chartSlugsFor(file, pages = (cached ??= chartStories())) {
  const name = PER_KIND.map((re) => re.exec(file)?.[1]).find(Boolean);
  const own = name && [kebab(name), `${kebab(name)}-chart`].find((slug) => pages.has(slug));
  if (!own) return [...pages.keys()];
  const component = pascal(own);
  const importers = [...pages].filter(([, names]) => names.has(component)).map(([slug]) => slug);
  return [...new Set([own, ...importers])];
}
