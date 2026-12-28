/**
 * `@ui-organized/vue/nuxt`: the Nuxt module.
 *
 * ```ts
 * // nuxt.config.ts
 * export default defineNuxtConfig({
 *   modules: ["@ui-organized/vue/nuxt"],
 * });
 * ```
 *
 * Each component module imports its own stylesheet from `@ui-organized/core`
 * (see the header of `index.ts`). A bundler handles that import, but Nuxt
 * leaves dependencies external on the server and Node can't load a `.css`
 * file, so without this every server-rendered page answered 500 with
 * `Unknown file extension ".css"` (#245). Adding the package to
 * `build.transpile` makes Nuxt bundle it, stylesheet imports included.
 *
 * `@ark-ui/vue` goes in too. With the components bundled and Ark left
 * external, the production server stopped on `ERR_MODULE_NOT_FOUND` for
 * `.output/server/@ark-ui/vue/dist/components/factory.js`, a path Nitro wrote
 * for the `@ark-ui/vue/factory` import.
 *
 * The blocks, charts and table packages are deliberately not named. The
 * server build matches a transpile name anywhere in a module's path, so
 * `@ui-organized/vue` already bundles `@ui-organized/vue-charts` and the
 * rest. The browser build is the problem: Nuxt keeps every name listed here
 * out of Vite's dependency pre-bundling, and naming `@ui-organized/vue-charts`
 * left Unovis's CommonJS dependency `striptags` unconverted, so `nuxt dev`
 * failed in the browser with "does not provide an export named 'default'".
 *
 * It adds nothing else. The stylesheets are still yours to list in `css`, and
 * icons are still registered from a plugin.
 *
 * Nuxt calls a module as a function of its options and the Nuxt instance, and
 * reads `getMeta` if there is one, which is all `defineNuxtModule` produces.
 * Writing that by hand keeps `@nuxt/kit` out of this package's dependencies,
 * and the types below are structural for the same reason. This file imports
 * nothing, so Nuxt can load it in Node without loading the components.
 */

/** What the module adds to `build.transpile`. */
export const transpile = ["@ui-organized/vue", "@ark-ui/vue"] as const;

/** The part of the Nuxt instance this module touches. */
export interface NuxtLike {
  options: {
    build?: {
      transpile?: unknown[];
    };
  };
}

/** What the module tells Nuxt about itself. Open-ended, as Nuxt's `ModuleMeta` is. */
export interface UiOrganizedNuxtModuleMeta {
  name: string;
  [key: string]: unknown;
}

export interface UiOrganizedNuxtModule {
  (options: unknown, nuxt: NuxtLike): void;
  getMeta(): Promise<UiOrganizedNuxtModuleMeta>;
}

const uiOrganizedVue: UiOrganizedNuxtModule = Object.assign(
  (_options: unknown, nuxt: NuxtLike): void => {
    const build = (nuxt.options.build ??= {});
    const list = (build.transpile ??= []);
    for (const name of transpile) {
      if (!list.includes(name)) list.push(name);
    }
  },
  {
    getMeta: () => Promise.resolve({ name: "@ui-organized/vue" }),
  },
);

export default uiOrganizedVue;
