import { defineConfig } from "tsup";

/**
 * Three entries.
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
 *
 * `@unovis/ts` stays external. Its deep entry points (never its root barrel,
 * see CHARTS.md) are resolved and tree-shaken by the consumer's bundler.
 */
export default defineConfig((options) => ({
  entry: { index: "src/index.ts", testing: "src/testing.ts", maps: "src/maps.ts" },
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds, as table-core does: a watcher that wipes dist
  // on start races every package reading it under `pnpm dev`.
  clean: !options.watch,
}));
