import { defineConfig } from "tsup";

/**
 * One entry, as in react-table. React and `@ui-organized/react` externalise
 * from peerDependencies, so a consumer never gets a second copy of either.
 *
 * `@ui-organized/charts-core` is a real dependency and therefore external too,
 * which for its stylesheet import would leave `dist/index.css` empty. Pulling
 * only the CSS subpath back in re-exports core's stylesheet as
 * `@ui-organized/react-charts/styles`, so a consumer imports one path. The JS
 * stays external, so the Unovis mount is never duplicated into this bundle.
 */
export default defineConfig((options) => ({
  entry: { index: "src/index.ts" },
  format: ["esm", "cjs"],
  dts: true,
  external: ["react", "react-dom", "@ui-organized/react"],
  noExternal: [/^@ui-organized\/charts-core\/styles/],
  splitting: false,
  // `"use client"` first in both outputs, so a React Server Component can
  // import the components (#244). esbuild drops directives from the sources it
  // bundles, so it has to be a banner; see @ui-organized/react's tsup config.
  banner: { js: '"use client";' },
  sourcemap: false,
  clean: !options.watch,
}));
