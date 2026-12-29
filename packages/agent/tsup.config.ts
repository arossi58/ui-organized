import { defineConfig } from "tsup";

/**
 * Three entries. `cli` is the installer. `design` is the script the skills run: it's
 * copied into the user's project, so it bundles to one readable file with no
 * dependencies, and `.mjs` runs whatever the project's package.json says. `theme` is
 * the Theme Builder without its interface, loaded only to make a UI Organized theme.
 */
export default defineConfig({
  entry: { cli: "src/cli.ts", design: "src/scan/main.ts", theme: "src/theme/uio.ts" },
  format: ["esm"],
  outExtension: () => ({ js: ".mjs" }),
  splitting: false,
  clean: true,
  sourcemap: false,
  external: ["@ui-organized/cli", "./theme.mjs"],
  noExternal: [/^@ui-organized\/(tokens|utils)/, "zustand"],
  esbuildOptions(options) {
    options.alias = { "#theme-builder": "./src/theme/builder.ts", react: "./src/theme/no-react.ts" };
  },
});
