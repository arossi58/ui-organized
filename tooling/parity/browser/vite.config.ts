import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";

/**
 * The three harness pages the browser parity gate drives.
 *
 * One Vite app rather than three, because the three pages must resolve the same
 * workspace packages the same way — separate configs are three chances for the
 * gate to compare a stale build of one library against a fresh build of another.
 * The pages themselves stay separate: each library portals into `document.body`,
 * and rendering them together would interleave three sets of overlays in one
 * document.
 */
/**
 * The hydration harness's pages, `/ssr/<framework>?component=…`.
 *
 * Each request renders the scenario on the server with its own framework
 * (`hydrate/server.ts`, loaded through `ssrLoadModule` so it compiles the same
 * fixtures the browser pages use), and the page it returns hydrates that markup
 * with `hydrate/<framework>.ts`. `hydration.browser.spec.ts` drives it.
 */
function hydration(): Plugin {
  return {
    name: "parity-hydration",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? "/", "http://127.0.0.1");
        const match = /^\/ssr\/(react|svelte|vue|angular)$/.exec(url.pathname);
        if (!match) return next();
        try {
          const { renderPage } = await server.ssrLoadModule("/hydrate/server.ts");
          const { caseFromParams } = await server.ssrLoadModule("/hydrate/shared.ts");
          const html = await renderPage(caseFromParams(match[1], url.searchParams));
          res.setHeader("content-type", "text/html; charset=utf-8");
          res.end(await server.transformIndexHtml(req.url ?? "/", html));
        } catch (error) {
          if (error instanceof Error) server.ssrFixStacktrace(error);
          res.statusCode = 500;
          res.setHeader("content-type", "text/plain; charset=utf-8");
          res.end(error instanceof Error ? (error.stack ?? error.message) : String(error));
        }
      });
    },
  };
}

export default defineConfig({
  // Vite's root defaults to the working directory, not the config file's, and
  // the harness is always launched from the package root.
  root: import.meta.dirname,
  plugins: [svelte({ hot: false }), vue(), hydration()],
  /**
   * For the hydration harness's server renders. A dependency Vite leaves
   * external is loaded by Node itself, which cannot load `.css`: the Vue
   * library imports each component's stylesheet from its JavaScript, so it is
   * compiled by Vite instead, with Ark's Vue package, whose files it imports.
   * The Svelte packages need nothing here: vite-plugin-svelte compiles every
   * package that ships `.svelte` files.
   */
  ssr: {
    noExternal: [/^@ui-organized\/vue/, "@ark-ui/vue"],
    // `resolve.conditions` below names `browser`, which would resolve `svelte`
    // to its client runtime on the server too: a component compiled for the
    // server then reads its context from the other copy and throws.
    resolve: { conditions: ["svelte", "style"] },
  },
  // Set explicitly rather than inherited from the package's tsconfig, which
  // covers `src` and not this directory.
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react",
    tsconfigRaw: {
      compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false },
    },
  },
  resolve: {
    /**
     * `style` is for `@angular/cdk/overlay-prebuilt.css`, which the CDK exports
     * under that condition alone. Angular's own builder applies it; Vite does
     * not by default, so the import fails with "no known conditions" rather
     * than with a missing file. The rest of the list is Vite's default, which
     * naming any condition at all replaces.
     *
     * `svelte` is named too, now that a package in this repo ships **runes as
     * source** — `@ui-organized/svelte-table`'s `dist` carries `.svelte.js`
     * files, which is what `svelte-package` emits for `.svelte.ts`. It is the
     * condition `vite-plugin-svelte` uses to recognise a Svelte library, and
     * leaving it to the `default` fallback works only by accident.
     */
    conditions: ["svelte", "style", "module", "browser", "development|production"],
  },
  server: {
    // Playwright reaches the server over 127.0.0.1; the default `localhost`
    // bind is reachable over IPv6 only on some machines.
    host: "127.0.0.1",
    // The case list lives in ../src and is shared with the SSR gate.
    fs: { allow: [".."] },
  },
});
