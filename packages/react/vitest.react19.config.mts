import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { defineConfig } from "vitest/config";

/**
 * The same suite, against React 19.
 *
 * This package develops against React 18 (its devDependencies) and allows
 * `>=18`, but most of the apps that install it run 19, and some bugs show on 19
 * alone: #211, a Tour that never started under StrictMode, passed every test
 * here because nothing here ran 19. `quality:unit` runs both, this config second
 * (`scripts/quality/unit.mjs`).
 *
 * React 19 comes from `@ui-organized/react-19` (tooling/react-19), not from npm
 * aliases in this package: next to React 18, pnpm links an aliased react-dom 19
 * to React 18, and react-dom's own `require("react")` then loads the wrong one.
 * In a package of its own the two are linked to each other.
 */
const fromHere = createRequire(import.meta.url);
const react19 = createRequire(fromHere.resolve("@ui-organized/react-19/package.json"));

/**
 * The icon packages that have no `exports` map, at their ES module build.
 *
 * Vitest resolves packages without one to `main` (it sets `mainFields: []`),
 * which for these is CommonJS, and a CommonJS file's `require("react")` is
 * answered by Node, with the React 18 pnpm linked beside it, inlined or not.
 */
const esmBuild = Object.fromEntries(
  ["lucide-react", "@tabler/icons-react"].map((name) => {
    const manifest = fromHere.resolve(`${name}/package.json`);
    const { module } = JSON.parse(readFileSync(manifest, "utf8")) as { module: string };
    return [name, resolve(dirname(manifest), module)];
  }),
);

export default defineConfig({
  plugins: [
    {
      name: "ui-organized:react-19",
      enforce: "pre",
      resolveId(id) {
        // Every entry point, so `react/jsx-dev-runtime`, `react-dom/client`,
        // `react-dom/server` and `react-dom/test-utils` follow without a list.
        if (/^react(-dom)?(\/.*)?$/.test(id)) return react19.resolve(id);
        return esmBuild[id] ?? null;
      },
    },
  ],
  test: {
    server: {
      deps: {
        /**
         * The resolver above sees only the modules vite loads. Anything left
         * external is loaded by Node, which finds the React 18 that pnpm linked
         * beside it, so every dependency that imports React is inlined: Ark and
         * zag, and the icon packages the tests register. A React 18 element
         * rendered by React 19 is "from an older version of React", and a
         * second copy of React breaks every hook. The setup file fails the run
         * if one is missed.
         */
        inline: [
          /@ark-ui\//,
          /@zag-js\//,
          /lucide-react/,
          /@tabler\/icons-react/,
          /@heroicons\/react/,
        ],
      },
    },
    setupFiles: ["./vitest.react19.setup.ts"],
  },
});
