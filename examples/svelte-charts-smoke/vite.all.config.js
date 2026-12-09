import { svelte } from "@sveltejs/vite-plugin-svelte";

/**
 * The every-chart app in `all/`, otherwise built exactly as the core app is
 * (vite.config.js). Its output sits under dist/ so it is ignored with it. The
 * Svelte config stays one level up, beside the core app's.
 */
export default {
  root: "all",
  plugins: [svelte({ configFile: "../svelte.config.js" })],
  logLevel: "error",
  build: { outDir: "../dist/all", emptyOutDir: true },
};
