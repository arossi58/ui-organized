import react from "@vitejs/plugin-react";

/**
 * The every-chart app in `all/`, otherwise built exactly as the core app is
 * (vite.config.js). Its output sits under dist/ so it is ignored with it.
 */
export default {
  root: "all",
  plugins: [react()],
  logLevel: "error",
  build: { outDir: "../dist/all", emptyOutDir: true },
};
