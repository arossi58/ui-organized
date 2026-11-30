import { defineConfig } from "tsup";

/**
 * Two entries.
 *
 * - `index`: the framework-free API and, through `src/index.ts`'s side-effect
 *   imports, the whole chart stylesheet as `dist/index.css`. That is how
 *   `@ui-organized/table-core` and `@ui-organized/react` do it too.
 * - `testing`: the DOM polyfills Unovis needs in jsdom, published as
 *   `@ui-organized/charts-core/testing`. It is a separate entry so nothing a
 *   page loads carries test shims.
 *
 * `@unovis/ts` stays external. Its deep entry points (never its root barrel,
 * see CHARTS.md) are resolved and tree-shaken by the consumer's bundler.
 */
export default defineConfig((options) => ({
  entry: { index: "src/index.ts", testing: "src/testing.ts" },
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: false,
  // Clean only for one-off builds, as table-core does: a watcher that wipes dist
  // on start races every package reading it under `pnpm dev`.
  clean: !options.watch,
}));
