# @ui-organized/cli

## 0.6.0

### Minor Changes

- 283da24: `theme` prints the mode pin with its next steps.

  Right after the stylesheets, it now tells you to pin the theme's default mode on your page's root element, and names the page: `index.html` for Vite, `src/index.html` for the Angular CLI and `src/app.html` for SvelteKit:

  ```html
  <html lang="en" data-theme="light"></html>
  ```

  Without it, the token baseline reads the page as dark, and a light theme's inverse sections came out light on light. The mode comes from the theme's own header, so a dark theme is pinned dark. A theme exported to follow the system setting is left unpinned, because pinning would stop it following.

- 7b35755: `uiorg theme` reads themes with mode groups (several brands, densities, high contrast), and `uiorg theme merge` makes one.
  - **`--modes` and `--default`.** `uiorg theme acme-globex-theme --modes brand:acme` keeps the modes it names, and `--default brand:globex,theme:dark` chooses the mode a page gets without the attribute. Either rebuilds `theme.css` from the bundle's `theme.json`, and writes `theme.json` and `fonts.ts` to match. A group left with one mode is folded away, so keeping one brand gives a plain Light/Dark theme.
  - **`uiorg theme merge <a> <b> --group brand`** turns separate exports into one theme with a mode each, and writes it as a folder to apply with `uiorg theme`.
  - **Coverage per combination of modes.** With `theme.json` in the bundle, the token check runs for each combination (Light and Dark, or Acme · Dark and Globex · Light) instead of the stylesheet as a whole. The output lists the theme's modes, and its next steps show the attributes that switch them.
  - **theme.css against theme.json.** A warning names the differences when the two disagree, such as a `theme.css` edited by hand, and when `theme.json` doesn't read.

  Still no runtime dependencies: the theme reading is bundled in from `@ui-organized/tokens`.

- 7766c5f: Inverse sections: `data-tone="inverse"` gives an element the opposite of the page's mode, such as a dark band on a light page, with no JavaScript.
  - **Every theme stylesheet carries the rules.** `variables.css`, the Theme Builder's `theme.css`, the `@ui-organized/react-vite` plugin and `@ui-organized/export`'s CSS each add one block per mode after their mode blocks. It holds `color-scheme` and that mode's full colour map, under `:where(:root[data-theme="<other>"]) [data-tone="inverse"]`. The blocks weigh the same as `[data-theme]`, so a theme loaded after the tokens overrides their inverse rules by order, as it overrides their modes. A `system` theme adds a last block for a dark OS preference.
  - **The mode blocks themselves are unchanged**, so tools that look them up by selector still find them.
  - **Tone resolves against `<html>`'s `data-theme`** and doesn't nest. An element that sets `data-theme` itself keeps that mode inside an inverse section.
  - **`@ui-organized/tokens` exports the selector helpers:** `INVERSE_TONE`, `inverseToneSelector`, `inverseToneBlock`, `inverseToneBlocks`, `modeOverrideSelector` and `oppositeMode`. `modeOverrideSelector` is for a stylesheet that overrides a few colours per mode on top of a theme, such as a live brand.
  - **`@ui-organized/export`** adds the inverse blocks only when the document has both modes.
  - **The CLI warns** when a two-mode `theme.css` has no inverse rules, which means it was exported before them. Re-export it from the Theme Builder.

## 0.5.0

### Minor Changes

- 100826f: `uiorg theme` now sets up the library your project uses, not just React. It reads which one from package.json, or takes `--framework react|svelte|vue|angular`, and the steps it prints at the end follow that library's Get started page: the `@ui-organized/tokens` baseline first, then the library's own stylesheet (`styles.css` for Svelte and Vue), and in an Angular CLI project the `angular.json` `"styles"` list instead of imports. It names the right icon package for the library, pinned to `@34` for `@ng-icons` on Angular 21, and skips install commands for packages you already list.

  `icons.ts` is React's `IconProvider` config and failed to compile anywhere else, so it's now only written in a React project. Svelte, Vue and Angular get their own provider printed with the theme's icon settings instead (Vue's `icon-style`, Angular's `provideIconConfig`). React gets the `<IconProvider {...iconConfig}>` step that was missing, so the `icons.ts` it writes is actually used. A theme that picks Heroicons warns on Svelte, which has no Heroicons adapter.

  Token coverage is checked for all four libraries. The contract now comes from `@ui-organized/core` through your installed library, so it works with pnpm and with a library hoisted to a monorepo root; React 5.x still uses its own copy. At a monorepo root that declares no library, the CLI names the package to pass to `--cwd`.

  Only a check that ran and passed shows `✓`. "Token coverage not checked" is a warning (`!`), and context such as an unreachable Google Fonts shows as `·`. With `--force`, a blocking finding now prints "Applying anyway (--force)" instead of "Not applied" before applying, and the exit code is still 1. The import-order note names the real tie: `theme.css` and `@ui-organized/tokens/variables.css` both declare on `:root`.

  `uiorg init` pins `@ui-organized/mcp@0.1.0` for a 6.0.x library. The server's own 6.0.0 was never published, so the pin it wrote before couldn't install; 0.1.0 was built from 6.0.0 and carries its data. 6.1.0 and later pin their own version, as before.

  Re-running `init` keeps what you added to the `ui-organized` entry in `.mcp.json`, such as `env`, and keeps the file's indentation. A file that already says what init would write is left alone and reported unchanged. The `ui-organized-figma` skill and the Cursor rules, which init owns whole, are reported as "replaced" when they had changed. A rules file whose end marker was deleted no longer loses the text after it on the next run, and `init --cwd` without a directory now says so.

### Patch Changes

- ed4dc70: The agent rules and the `ui-organized-figma` skill that `uiorg init` writes now point Figma links at Figma's own MCP server first. They used to send agents to `get_figma_frame` first, which can't match components or variables until the library's components are linked to Figma, and the skill wrongly said it returned them "already resolved". Re-run `uiorg init` to update the files.

## 0.4.0

### Minor Changes

- f3eb1dd: `uiorg init` now works at the root of a monorepo. It reads the workspace packages listed in `pnpm-workspace.yaml` or package.json `workspaces` as well as the root package.json, so a project whose library is declared in `apps/web` or `packages/editor` no longer has to be set up from a stand-in. The files are still written at the root, where your agent starts.

  It also pins `@ui-organized/mcp` to the version of the library you have installed, such as `@ui-organized/mcp@6.0.0`. Without a pin, npx ran the newest server, which can describe props your version doesn't have. Re-running init after an upgrade moves the pin. It refuses, and writes nothing, when it can't read a usable version, when workspace packages are on different versions, or when the library is older than 6.0.0, the first release with a matching server.

## 0.3.0

### Minor Changes

- 688d510: Add `uiorg init`, which sets up a project's AI agents with the design system's rules and MCP server, and publish `@ui-organized/mcp`, which serves component specs and design tokens to agents.

  Both cover all four libraries. `init` detects whether the project uses React, Svelte, Vue or Angular (or takes `--framework`) and writes that library's rules; the MCP server answers for that library (`--framework`), with props scanned from its own source, its own imports and markup, and Figma frames rendered as its own templates.

  To build from a Figma link, `init` also installs a `ui-organized-figma` skill for Claude Code (and a matching rule for Cursor). It works with this server's own Figma reader when `FIGMA_TOKEN` is set, and with Figma's own MCP server when it isn't. `get_token` accepts Figma variable names as they appear in a design, such as `spacing/space-02` or `var(--spacing\/space-02,8px)`, and returns the real token.

## 0.2.1

### Patch Changes

- 0a1409d: Fix: the CLI did nothing when installed. `0.2.0` produced no output and exit 0 for every invocation, including `--help`, when run the way its own README documents.

  The entry point was guarded so that importing the module (which the tests do) wouldn't execute the CLI:

  ```js
  if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
  ```

  npm and npx install bins as symlinks. Node resolves an ES module's `import.meta.url` through the _real_ path while `process.argv[1]` holds the _symlink_ path, so the guard was never true and `main()` never ran. Nothing threw, so it read as a usage error on the caller's side rather than a broken tool.

  The guard only existed to reconcile one module doing two jobs, so the fix is to stop merging them: `dist/cli.js` is the bin and calls `main()` unconditionally; `dist/index.js` is the library and never self-executes. `@ui-organized/export` was already shaped this way.

  Also:
  - **No arguments now prints usage and exits 2.** It previously exited 0, which made a completely broken CLI indistinguishable from a working one — and is a large part of why this took so long to identify.
  - **`--version` reports the real version.** It was a hardcoded literal that drifted: `0.2.0` shipped reporting `0.1.0`. It now reads `package.json`.
  - **A smoke test packs the tarball, installs it, and runs the bin through the symlink**, asserting on output rather than exit codes. No unit test could have caught the original bug — calling `main()` from a test bypasses the entry point, which is where the bug was. It runs in CI and in `pnpm release`, so a manual publish is gated too. It builds the package itself rather than relying on something else having done so, and refuses to run against an unbuilt `dist/` with one clear message instead of a cascade of misleading failures.

## 0.2.0

### Minor Changes

- 92af28d: New package: `@ui-organized/cli`, a `uiorg` command for applying a theme bundle.

  ```sh
  npx @ui-organized/cli theme ~/Downloads/my-theme.zip
  ```

  The copying isn't the point — that's `unzip && cp`. The point is validating at the moment you apply, which only the design system can do because it's the only thing that knows its own contract. Four things that were previously silent now get reported before anything lands on disk:
  - **Token coverage** — diffed against `token-contract.json` from your installed `@ui-organized/react`, which is generated from the component CSS and so can't drift. A theme missing a property blocks the apply and names every one.
  - **Fonts named but not loadable** — `theme.css` copied and `fonts.ts` forgotten. The head keeps loading the previous theme's typefaces while the new metrics apply over them, which reads as a deliberate choice.
  - **Weights the family doesn't ship** — fetches each `css2` URL and diffs the returned `@font-face` rules. The endpoint answers `200` and omits the face, so a status check proves nothing.
  - **Cascade conflicts** — a `--type-font-*` declaration in your own CSS that will silently beat the theme.

  It also strips the uncompilable `import { IconProvider }` from an `icons.ts` produced by an older Theme Builder.

  `--dry-run` writes nothing and reports identically. Running it twice is a no-op. It refuses to overwrite when the working tree is dirty, detects where your `theme.css` already lives rather than assuming a layout, and reads your lockfile so the commands it suggests use your package manager. Zero dependencies — the zip reader is built on Node's `zlib`, so `npx` has nothing to download first and it behaves the same on Windows.
