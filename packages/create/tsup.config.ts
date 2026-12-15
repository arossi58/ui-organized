import { defineConfig } from "tsup";

/** One entry, the bin. Its shebang is the first line of src/index.ts. */
export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm"],
  clean: true,
  sourcemap: false,
  external: ["@ui-organized/cli"],
});
