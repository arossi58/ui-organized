import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig } from "tsup";

const USE_CLIENT = '"use client";';

/**
 * Moves `"use client"` back to the top of any emitted file where it isn't.
 *
 * The banner below puts it first in every ESM file, but the CJS build splits
 * through tsup's own CJS pass, which writes `"use strict"`,
 * `exports.__esModule` and its interop helpers above the banner. A directive
 * after a statement is just a string, so Next.js would read those files as
 * server modules. tsup runs user plugins before that pass, so a plugin can't
 * fix it; `onSuccess` runs after every format is written.
 *
 * Sourcemaps are off. If they're ever turned on, this shifts the first line of
 * each CJS file, so move the fix into the map too or drop CJS splitting.
 */
async function hoistUseClient(dir: string): Promise<void> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      await hoistUseClient(file);
      continue;
    }
    if (!/\.(c|m)?js$/.test(entry.name)) continue;
    const code = await readFile(file, "utf8");
    if (code.startsWith(USE_CLIENT)) continue;
    await writeFile(file, `${USE_CLIENT}\n${code.replace(USE_CLIENT, "")}`);
  }
}

/**
 * Five entries, and the split is the point.
 *
 * `index` must not reach any icon library — that is what makes the optional
 * peers genuinely optional. Each `icons/*` entry is the only module that imports
 * its library, so a consumer who imports `icons/lucide` never resolves Tabler or
 * Heroicons, and a bundler never tries to.
 *
 * `preview` is the odd one out: it's tooling for surfaces that show components
 * (docs stages, inspectors), kept out of `.` so the library's public API stays
 * the components. Its context object is `globalThis`-keyed precisely because
 * this entry and `index` get separate copies of the module in the CJS build.
 *
 * Output names are chosen to match the `exports` map in package.json:
 * `dist/icons/lucide.mjs` ← `src/icons/entry-lucide.ts`.
 */
export default defineConfig((options) => ({
  entry: {
    index: "src/index.ts",
    "icons/lucide": "src/icons/entry-lucide.ts",
    "icons/tabler": "src/icons/entry-tabler.ts",
    "icons/heroicons": "src/icons/entry-heroicons.ts",
    preview: "src/preview/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  // react/react-dom and the icon peers are externalised from peerDependencies
  // automatically; react is named here to match the previous CLI invocation.
  external: ["react"],
  // Component CSS now lives in @ui-organized/core, but tsup externalises every
  // dependency by default — which for a stylesheet means the import survives
  // into the output and \`dist/index.css\` comes out empty, silently breaking the
  // \`@ui-organized/react/styles\` entry point. Only the CSS subpaths are pulled
  // back in; the JS API stays external so the variant recipes are not duplicated
  // into this bundle.
  //
  // Every CSS subpath has to be named here. `base.css` was missed when it moved
  // into core, and the failure is silent in exactly the way this comment warns
  // about: the import survives into the output, the rule never reaches
  // `dist/index.css`, and nothing fails until someone notices a `hidden` part
  // still taking up space.
  noExternal: [/^@ui-organized\/core\/(components\/|typography\.css|base\.css)/],
  // Shared modules become a chunk both entries import, rather than being inlined
  // twice. The icon registry doesn't depend on this — it's keyed on globalThis
  // precisely because the CJS build can't split — but it keeps the ESM output
  // from carrying two copies of the component library.
  splitting: true,
  // Every emitted file starts with `"use client"`, entries and shared chunks,
  // ESM and CJS alike. Nearly every component reaches React context (Ark's
  // machines, IconProvider, DirectionProvider), so without the directive a
  // React Server Component that imports even `<Button>` fails: `next dev`
  // answers 500 with "createContext only works in Client Components" and
  // `next build` stops on "createContext is not a function" (#244).
  //
  // It has to be added to the output. esbuild drops module-level directives
  // from the sources it bundles, so a `"use client"` in src/ never reaches
  // dist. The banner is text prepended to every output file, chunks included;
  // `hoistUseClient` above repairs the CJS files where tsup's CJS pass buries
  // it. `src/useClient.test.ts` checks every file in dist.
  //
  // The cost: from a Server Component every export of the package, helpers and
  // constants included, is a client reference. See "Server Components" in the
  // README for what that rules out.
  banner: { js: USE_CLIENT },
  onSuccess: () => hoistUseClient("dist"),
  sourcemap: false,
  // Clean only for one-off builds. A watcher that wipes dist on start races
  // every package reading it: under `pnpm dev` all watchers start together, and
  // a dependent whose first build lands in that gap fails and stays broken until
  // one of its own files changes. Watch builds overwrite in place instead.
  clean: !options.watch,
}));
