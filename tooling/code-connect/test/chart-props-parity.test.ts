/**
 * Every chart takes the same props in all four libraries.
 *
 * The charts share one model per kind in charts-core, but each library still
 * declares its own props, because the docs and these scans read the
 * declarations. This holds the four declarations to the same names, read from
 * each library's own scan, so a prop added in React and forgotten in Angular
 * fails here rather than in a reader's editor.
 *
 * The names may differ only where the library has its own idiom for the same
 * thing, and those are listed in `idiom` below.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

interface Entry {
  codeName: string;
  codePath: string;
  reactName?: string;
  props: { name: string }[];
}
const scan = (path: string) =>
  (JSON.parse(readFileSync(join(REPO, path), "utf8")) as { components: Entry[] }).components;

const REACT = scan("manifest/components.json");
const OTHERS = {
  svelte: scan("manifest/frameworks/svelte.json"),
  vue: scan("manifest/frameworks/vue.json"),
  angular: scan("manifest/frameworks/angular.json"),
};
type Library = "react" | keyof typeof OTHERS;

const CHARTS = REACT.filter((c) => c.codePath.startsWith("packages/react-charts/"));

/**
 * A prop that is a library's own way of saying something the others say
 * differently, so it is left out of the comparison.
 */
function idiom(library: Library, prop: string, all: ReadonlySet<string>): boolean {
  // Svelte's root element class; React's `className` is never scanned.
  if (library === "svelte" && prop === "class") return true;
  // Content for the empty state: a slot in Vue, projected content in Angular.
  if ((library === "react" || library === "svelte") && prop === "empty") return true;
  // A change callback for a prop Vue makes a `v-model` and Angular a `model()`.
  const changed = /^on([A-Z]\w*)Change$/.exec(prop)?.[1];
  return Boolean(changed && all.has(changed[0]!.toLowerCase() + changed.slice(1)));
}

function propsOf(library: Library, entry: Entry): string[] {
  const all = new Set(entry.props.map((p) => p.name));
  return [...all].filter((name) => !idiom(library, name, all)).sort();
}

describe("chart props across the four libraries", () => {
  it("finds the charts in the React scan", () => {
    expect(CHARTS.map((c) => c.codeName)).toEqual(
      expect.arrayContaining([
        "LineChart",
        "AreaChart",
        "BarChart",
        "DonutChart",
        "ScatterChart",
        "DotChart",
        "ComposedChart",
        "WaterfallChart",
        "FunnelChart",
        "CandlestickChart",
        "DistributionChart",
        "MapChart",
        "GaugeChart",
        "RadarChart",
        "RadialChart",
        "HistogramChart",
        "SankeyChart",
        "TreeChart",
        "NetworkChart",
        "GanttChart",
        "HeatmapChart",
        "WaffleChart",
        "TreemapChart",
        "SunburstChart",
        "MarimekkoChart",
        "Sparkline",
      ]),
    );
  });

  for (const chart of CHARTS) {
    describe(chart.codeName, () => {
      const react = propsOf("react", chart);
      for (const [library, entries] of Object.entries(OTHERS) as [keyof typeof OTHERS, Entry[]][]) {
        it(`${library} takes the same props as React`, () => {
          const own = entries.find((e) => e.reactName === chart.codeName);
          expect(own, `${library} has no ${chart.codeName}`).toBeDefined();
          expect(propsOf(library, own!)).toEqual(react);
        });
      }
    });
  }
});
