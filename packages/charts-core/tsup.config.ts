import { defineConfig } from "tsup";
import { layerFile } from "../../scripts/css-layer.mjs";

/**
 * Four entries.
 *
 * - `index`: the framework-free API and, through `src/index.ts`'s side-effect
 *   imports, the whole chart stylesheet as `dist/index.css`. That is how
 *   `@ui-organized/table-core` and `@ui-organized/react` do it too.
 * - `testing`: the DOM polyfills Unovis needs in jsdom, published as
 *   `@ui-organized/charts-core/testing`. It is a separate entry so nothing a
 *   page loads carries test shims.
 * - `maps`: MapChart's shapes, from world-atlas and us-atlas, published as
 *   `@ui-organized/charts-core/maps`. Those two are devDependencies, so tsup
 *   bundles their JSON in, and no consumer resolves them; nothing in `index`
 *   imports this entry, so map data reaches only a page that asks for it.
 * - `download`: saving a chart as SVG or PNG, published as
 *   `@ui-organized/charts-core/download`. The adapters' Download buttons
 *   reach it through a dynamic `import()` in their click handler, so a page
 *   whose charts don't set `exportable` never loads it. With `splitting` off
 *   it carries its own copy of `serializeChartSvg`, which `index` also
 *   exports; that copy only loads on a click.
 * - `zoom`: brush and zoom (Unovis' Brush, the range math, the strip), published
 *   as `@ui-organized/charts-core/zoom`. Nothing in `index` imports it either:
 *   an adapter loads it with `import()` when a chart turns `zoom` on, so a
 *   consumer's bundler makes it a chunk only a zooming page fetches. It
 *   carries its own copy of the few modules it shares with `index` (`format`,
 *   `frame`); what holds state it borrows from the loader (`ChartZoomHost`).
 *
 * `@unovis/ts` stays external. Its deep entry points (never its root barrel,
 * see CHARTS.md) are resolved and tree-shaken by the consumer's bundler.
 */
export default defineConfig((options) => ({
  entry: {
    index: "src/index.ts",
    testing: "src/testing.ts",
    maps: "src/maps.ts",
    download: "src/interaction/download.ts",
    zoom: "src/zoom/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds, as table-core does: a watcher that wipes dist
  // on start races every package reading it under `pnpm dev`.
  clean: !options.watch,
  // The bundled stylesheet goes in the `ui-organized` cascade layer (#225,
  // scripts/css-layer.mjs). Each framework's package copies or inlines this file.
  onSuccess: () => layerFile("dist/index.css"),
}));
