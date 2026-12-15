/**
 * Root ESLint config for the whole monorepo.
 *
 * Flat config resolves from the directory ESLint is invoked in and walks *up*,
 * so a single root config covers every workspace package — the ten packages
 * whose `"lint": "eslint src/"` script previously died on a missing config now
 * all resolve to this file.
 *
 * `.mjs` rather than `.js` because the root package.json has no `"type":
 * "module"`, which would make a bare `eslint.config.js` CommonJS.
 */
import react from "@ui-organized/eslint-config/react";

export default [
  ...react,

  {
    /**
     * Vite writes `<config>.timestamp-<n>.mjs` beside a config it has to
     * transpile, and deletes it when the run ends — unless the run is
     * interrupted, which leaves one behind. It is gitignored (`.gitignore:77`),
     * but flat config does not read `.gitignore`, so ESLint linted it anyway and
     * the blocking lint gate went red over a temp file's `var`.
     *
     * This has cost a red gate twice: once from a copy that got committed, and
     * once from a stray one on disk. Ignoring the pattern fixes both shapes.
     *
     * The eval's results are agent-written samples, kept on disk to score and
     * gitignored; a baseline sample is often not even valid TypeScript.
     *
     * `.angular/` is the Angular CLI's build cache (examples/angular-cli-smoke).
     * `ng serve` pre-bundles dependencies into it as minified JS, gitignored
     * and invisible to flat config for the same reason as the temp files above.
     * So are the starters' rendered variants, which include their builds.
     */
    ignores: [
      "**/*.timestamp-*.mjs",
      "tooling/code-connect/eval/results/**",
      "**/.angular/**",
      // scripts/smoke-starters.mjs renders each starter here and builds it.
      "templates/*/.variants/**",
      // Gitignored local trees, absent in CI: agent worktrees (whole
      // checkouts, which made a local run take twenty minutes) and the
      // tutorial video scripts.
      ".claude/**",
      "video-scripts/**",
    ],
  },

  {
    // Storybook CSF files carry one hard constraint: they must stay importable
    // as plain React modules, because apps/marketing/src/docs/registry.ts globs
    // them with `import.meta.glob(..., { eager: true })` to build the docs site.
    // The only Storybook import allowed is the type-only `Meta`/`StoryObj`,
    // which erases at compile time. A value import (`storybook/test`,
    // `storybook/preview-api`) would be bundled into the marketing app's
    // production output — which is why interaction tests live in
    // apps/storybook/interaction/ as Playwright specs instead of `play:`
    // functions. This rule makes that constraint enforceable rather than
    // folklore.
    files: ["apps/storybook/src/**/*.stories.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "storybook/test",
              message:
                "Story files must stay free of Storybook runtime imports — apps/marketing globs them as plain React modules, so this would ship in the marketing bundle. Write the interaction test in apps/storybook/interaction/ instead.",
            },
            {
              name: "storybook/preview-api",
              message:
                "Story files must stay free of Storybook runtime imports (see apps/marketing/src/docs/registry.ts).",
            },
            {
              name: "@storybook/test",
              message:
                "Story files must stay free of Storybook runtime imports. Write the interaction test in apps/storybook/interaction/ instead.",
            },
          ],
        },
      ],
    },
  },

  {
    // The framework boundary, enforced rather than merely intended.
    //
    // `@ui-organized/table-core` is what makes a Vue or Svelte data table a new
    // adapter rather than a fork: it owns the column model, the prop builders,
    // every behaviour and the entire stylesheet, and none of that may reach a
    // framework. The moment one `useState` lands in here the portability claim
    // is gone and nobody notices until the second adapter is attempted.
    //
    // `packages/table-core/src/*.test.ts` is covered too — a test that renders
    // with React would pull React into the package's devDependencies and make
    // the boundary a matter of trust again.
    files: ["packages/table-core/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message:
                "table-core is framework-free: it is the half a Vue/Svelte adapter reuses. Put anything that needs React in packages/react-table.",
            },
            {
              name: "react-dom",
              message:
                "table-core is framework-free. Put anything that needs React in packages/react-table.",
            },
            {
              name: "@ui-organized/react",
              message:
                "table-core must not depend on a framework's component library — composing with Button/Checkbox/Menu is the adapter's job.",
            },
            {
              name: "@tanstack/react-table",
              message:
                "Core pairs with @tanstack/table-core; each adapter pairs with its own TanStack adapter.",
            },
            {
              name: "@tanstack/react-virtual",
              message:
                "Core pairs with @tanstack/virtual-core; each adapter pairs with its own TanStack adapter.",
            },
            // Named once a Vue adapter existed. The list is not "React things"
            // — it is every framework with an adapter, and leaving Vue off it
            // after `@ui-organized/vue-table` landed would make the rule read as
            // "no React" rather than "no framework".
            {
              name: "vue",
              message:
                "table-core is framework-free: it is the half every adapter reuses. Put anything that needs Vue in packages/vue-table.",
            },
            {
              name: "@ui-organized/vue",
              message:
                "table-core must not depend on a framework's component library — composing with Button/Checkbox/Menu is the adapter's job.",
            },
            {
              name: "@tanstack/vue-table",
              message:
                "Core pairs with @tanstack/table-core; each adapter pairs with its own TanStack adapter.",
            },
            {
              name: "@tanstack/vue-virtual",
              message:
                "Core pairs with @tanstack/virtual-core; each adapter pairs with its own TanStack adapter.",
            },
          ],
          patterns: [
            {
              group: ["react/*", "react-dom/*", "@ui-organized/react/*", "@ui-organized/vue/*"],
              message: "table-core is framework-free: it is the half every adapter reuses.",
            },
          ],
        },
      ],
    },
  },
  {
    // The charts' framework boundary, the same rule as table-core's above.
    //
    // charts-core owns the one Unovis mount all four adapters share. If it
    // reached a framework, or one adapter drove Unovis its own way, the four
    // libraries would draw four different charts and the parity gate would be
    // comparing forks.
    files: ["packages/charts-core/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            ...["react", "react-dom", "vue", "svelte", "@angular/core"].map((name) => ({
              name,
              message:
                "charts-core is framework-free: it is the half every chart adapter reuses. Put framework code in packages/<framework>-charts.",
            })),
            ...["@ui-organized/react", "@ui-organized/vue", "@ui-organized/svelte", "@ui-organized/angular"].map(
              (name) => ({
                name,
                message: "charts-core must not depend on a component library; composing with EmptyState and Skeleton is the adapter's job.",
              }),
            ),
            ...["@unovis/react", "@unovis/vue", "@unovis/svelte", "@unovis/angular"].map((name) => ({
              name,
              message:
                "The charts drive @unovis/ts directly, through charts-core's mountChart. The framework wrappers drag map components into consumer builds (CHARTS.md).",
            })),
            // Unovis' barrels import its map and graph components, whose
            // `new URL("./maplibre-gl-worker.js", import.meta.url)` makes
            // every consumer's bundler emit a 485 KB worker nobody loads
            // (CHARTS.md). Deep entry points only.
            ...["@unovis/ts", "@unovis/ts/components", "@unovis/ts/containers", "@unovis/ts/types"].map(
              (name) => ({
                name,
                message:
                  "Import Unovis through a deep entry point (@unovis/ts/components/line), never a barrel: the barrels pull the map components and a 485 KB worker into every consumer's build.",
              }),
            ),
          ],
          patterns: [
            {
              group: ["react/*", "react-dom/*", "@ui-organized/react/*", "@ui-organized/vue/*", "@unovis/react/*", "@unovis/vue/*", "@unovis/svelte/*", "@unovis/angular/*"],
              message: "charts-core is framework-free, and reaches Unovis through @unovis/ts deep entry points only.",
            },
          ],
        },
      ],
    },
  },
  {
    // The blocks' framework boundary, the same rule as table-core's and
    // charts-core's. blocks-core is the class contract and the stylesheet; the
    // ports to Svelte, Vue and Angular reuse it as it stands, which they can
    // only do while it reaches no framework and no component library.
    files: ["packages/blocks-core/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            ...["react", "react-dom", "vue", "svelte", "@angular/core"].map((name) => ({
              name,
              message:
                "blocks-core is framework-free: it is the half every blocks adapter reuses. Put framework code in packages/<framework>-blocks.",
            })),
            ...["@ui-organized/react", "@ui-organized/vue", "@ui-organized/svelte", "@ui-organized/angular"].map(
              (name) => ({
                name,
                message: "blocks-core must not depend on a component library; composing blocks from SectionHeader, Button and Card is the adapter's job.",
              }),
            ),
          ],
          patterns: [
            {
              group: ["react/*", "react-dom/*", "@ui-organized/react/*", "@ui-organized/vue/*"],
              message: "blocks-core is framework-free: it is the half every blocks adapter reuses.",
            },
          ],
        },
      ],
    },
  },
  {
    /**
     * An Angular component draws its own glyphs through `glyph()`. A string on
     * `uioIcon` is a native icon name, which renders only if the app registered
     * an icon under exactly that name, and logs a warning otherwise. Clipboard's
     * copy and check and DateInput's calendar shipped that way, drawing nothing.
     *
     * This catches a literal in any template string, a component's `template:`
     * or a shared one such as `DATE_FIELD_TEMPLATE`: `name="calendar"`, or
     * `[name]="copied() ? 'check' : 'copy'"` without `glyph(` around it. A
     * string computed in the class (the table's sort arrow, once) is out of its
     * reach; the table smoke gate checks that one in a browser.
     */
    files: ["packages/angular/src/**/*.ts", "packages/angular-*/src/**/*.ts"],
    ignores: ["**/*.spec.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "TemplateElement[value.raw=/uioIcon[^>]*(\\sname=\"[a-z]|\\[name\\]=\"(?![^\"]*glyph\\()[^\"]*'[^']+')/]",
          message:
            "A component's own icon must be glyph('name'), not a string: Angular reads a string as a native icon name, which draws nothing unless the app registered that exact name. Expose glyph to the template (protected readonly glyph = glyph) and write [name]=\"glyph('…')\".",
        },
      ],
    },
  },
  {
    // The adapters never touch Unovis at all: charts-core mounts it for them.
    files: ["packages/react-charts/src/**", "packages/svelte-charts/src/**", "packages/vue-charts/src/**", "packages/angular-charts/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@unovis/*"],
              message: "A chart adapter draws through charts-core's mountChart, never Unovis directly, so all four libraries draw the same chart.",
            },
          ],
        },
      ],
    },
  },
];
