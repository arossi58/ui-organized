---
"@ui-organized/vue": minor
---

A Nuxt module, `@ui-organized/vue/nuxt`, so the library works with server rendering in one line (#245). Each component imports its own stylesheet, and Nuxt leaves dependencies external on the server, where Node can't load a `.css` file: in a default Nuxt 4 app every page answered 500 with `Unknown file extension ".css"`. Add the module to `nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  modules: ["@ui-organized/vue/nuxt"],
});
```

It adds `@ui-organized/vue` and `@ark-ui/vue` to `build.transpile`, which also covers `@ui-organized/vue-table`, `@ui-organized/vue-charts` and `@ui-organized/vue-blocks`, and does nothing else: stylesheets still go in `css`, and icons are still registered from a plugin. `@ark-ui/vue` is needed because with the library transpiled and Ark left external, the production server can fail with `ERR_MODULE_NOT_FOUND` for `.output/server/@ark-ui/vue/dist/components/factory.js`. The module adds no dependency to the package.

On 6.4 and earlier, set the same thing yourself: `build: { transpile: ["@ui-organized/vue", "@ark-ui/vue"] }`. How components import their CSS is unchanged.
