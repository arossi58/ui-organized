import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "node:path";

/**
 * Library build, as vue-table's: one entry, every dependency external. The
 * stylesheet belongs to @ui-organized/charts-core and is copied in after the
 * build (scripts/copy-styles.mjs), so Vite must not emit a copy here.
 */
export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: { index: resolve(import.meta.dirname, "src/index.ts") },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      external: ["vue", "clsx", /^@ui-organized\//, /^@unovis\//],
    },
    cssCodeSplit: false,
    emptyOutDir: true,
  },
});
