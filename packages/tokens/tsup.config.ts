import { defineConfig } from "tsup";

/**
 * Two entries: the package root, and `theme-document`, the theme.json reader
 * and stylesheet writer. The subpath keeps the CLI's bundle and the Figma
 * plugin's sandbox from pulling in the token pipeline (and Style Dictionary's
 * types) just to read a theme.
 */
export default defineConfig({
  entry: {
    index: "src/index.ts",
    "theme-document": "src/themeDocument/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
});
