/**
 * The Nuxt module (#245). A real Nuxt app is the only full check: building one
 * reproduces both failures it fixes, the dev server's `Unknown file extension
 * ".css"` and the production server's missing `@ark-ui/vue` file. This holds
 * what it does to a Nuxt instance, and that it loads with nothing else.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import uiOrganizedVue, { type NuxtLike, transpile } from "./nuxt.js";

const nuxtWith = (build?: { transpile?: unknown[] }): NuxtLike => ({ options: { build } });

describe("@ui-organized/vue/nuxt", () => {
  it("adds the library and Ark to build.transpile", () => {
    const nuxt = nuxtWith({ transpile: [] });
    uiOrganizedVue({}, nuxt);
    expect(nuxt.options.build?.transpile).toEqual(["@ui-organized/vue", "@ark-ui/vue"]);
  });

  // Nuxt keeps transpiled names out of the browser's dependency pre-bundling,
  // and Unovis, under vue-charts, needs it in `nuxt dev`. The server build
  // already bundles these through the `@ui-organized/vue` name. See nuxt.ts.
  it("leaves the blocks, charts and table packages out", () => {
    const nuxt = nuxtWith({ transpile: [] });
    uiOrganizedVue({}, nuxt);
    const list = nuxt.options.build?.transpile ?? [];
    for (const name of [
      "@ui-organized/vue-blocks",
      "@ui-organized/vue-charts",
      "@ui-organized/vue-table",
    ]) {
      expect(list).not.toContain(name);
    }
  });

  it("keeps what the app already transpiles and adds nothing twice", () => {
    const own = /my-lib/;
    const nuxt = nuxtWith({ transpile: [own, "@ark-ui/vue"] });
    uiOrganizedVue({}, nuxt);
    uiOrganizedVue({}, nuxt);
    const list = nuxt.options.build?.transpile ?? [];
    expect(list[0]).toBe(own);
    expect(list.filter((entry) => entry === "@ark-ui/vue")).toHaveLength(1);
    expect(list).toHaveLength(1 + transpile.length);
  });

  it("creates build.transpile when the config has none", () => {
    const nuxt = nuxtWith();
    uiOrganizedVue({}, nuxt);
    expect(nuxt.options.build?.transpile).toEqual([...transpile]);
  });

  it("names itself the way defineNuxtModule's getMeta does", async () => {
    await expect(uiOrganizedVue.getMeta()).resolves.toEqual({ name: "@ui-organized/vue" });
  });

  it("imports nothing, so Nuxt can load it without loading the components", () => {
    const source = readFileSync(new URL("./nuxt.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/^\s*import\s/m);
    expect(source).not.toMatch(/\bimport\(|\brequire\(/);
  });
});
