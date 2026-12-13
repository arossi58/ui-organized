import { defineConfig } from "vitest/config";
import { frameworkSlots } from "./framework-slots.ts";

// None of the marketing app's unit tests render anything: they cover the theme
// builder's state and export, the docs registry and its data, the lattice math,
// and the copy editor's source rewriting. So the node environment is enough, and
// a test that needs a browser global fakes just that one (savedThemes.test.ts
// brings its own localStorage). Kept separate from vite.config.ts so the build
// config stays free of test concerns.
export default defineConfig({
  // The docs' code samples import each library's slots through it, as the site does.
  plugins: [frameworkSlots()],
  test: {
    globals: false,
    environment: "node",
    include: ["src/**/*.test.ts", "copy-editor/**/*.test.ts", "scripts/**/*.test.ts"],
  },
});
