# @ui-organized/cli

## 0.7.1

### Patch Changes

- 85b7d59: In dark mode, error text and the red label of a destructive Menu or ContextMenu item, ghost destructive Button and Chip now reach 4.5:1 on every surface. Both tokens, `--color-status-error-message` and `--color-interactive-destructive-default-ghost`, move to `crimson.900` (#ff5e54) in dark mode. Before, Attachment's error text stood at 2.63:1 on the page and a Menu's Delete item at 4.32:1. Light mode is unchanged. The contrast test now holds both pairs at AA for every brand and neutral, not only in high contrast.

  The token stylesheet and every Theme Builder export now set `color-scheme` with each mode (`dark` on the default `:root`, `light` or `dark` on each `[data-theme]` block and inverse section). Scrollbars, form controls, autofill and native date pickers follow the theme, where before they stayed light on a dark page. The starters' `src/theme/` files carry both changes.

  LinkPage's link details are no longer faded to 80%. Faded, they fell under 4.5:1 on any brand whose button label stands below about 5.9:1 on its fill.

  Light-mode Tags with emphasis still fall short of 4.5:1. That gap is in the palette and is not changed here.

## 0.7.0

### Minor Changes

- 1095e64: `npm create @ui-organized@latest` (the new `@ui-organized/create`) and `uiorg create` start a new React, Svelte, Vue or Angular app with UI Organized set up the way Get Started describes and the theme in `src/theme/`. `--with table,charts,blocks` adds the extras, `--theme` applies a Theme Builder export, and `--agents` runs `uiorg init`. The CLI now ships its starters in `dist/templates/`.
- 90671da: The Theme Builder's `icons.ts` imports nothing now, so Svelte, Vue and Angular apps can use it as React apps do.

  It used to type its export with `import type { IconConfig } from "@ui-organized/react"`. Dropped into a Svelte, Vue or Angular app, that failed svelte-check, vue-tsc and `ng build`. The file now declares its own `ThemeIconConfig` type, with the same fields and the same values.
  - **`uiorg theme`** writes `icons.ts` for every library, not only React. The printed provider step imports `iconConfig` from it: spread into React's or Svelte's `IconProvider`, bound field by field on Vue's (`style` is `icon-style` there), or passed to Angular's `provideIconConfig`. A bundle without an `icons.ts` still gets the theme's values printed as props.
  - **Older bundles:** an `icons.ts` exported before this change is rewritten into the new form with the same settings when the CLI applies it.
  - **`@ui-organized/tokens/theme-document`** exports `iconsModuleSource`, the generator the Theme Builder and the CLI share, with `ThemeIconSettings`, `DEFAULT_ICON_SETTINGS` and `ICON_LIBRARIES`.

- 63d6af0: Adds `renderTemplate`, which turns one of the repo's starters (`templates/<framework>`) into a project, keeping only the extras asked for. `uiorg create` builds on it. The `uiorg` bin is now `bin/uiorg.js`, a two-line file that loads `dist/cli.js`, so pnpm links it in a workspace before the package is built.
- 8438045: `uiorg theme sync` writes a theme's font links and mode into your page, and `uiorg theme` lists the setup steps you've already done instead of printing them again.
  - **Head markers:** put `<!-- uiorg:head -->` and `<!-- /uiorg:head -->` inside your page's `<head>`. Between them, the CLI writes the theme's font links. On `<html>`, it sets the mode attributes: `data-theme`, or one attribute per group for a theme with modes. `uiorg theme` does this as part of applying a theme. Without the markers, your HTML is never touched.
  - **`uiorg theme sync`:** does the same for the theme already in your project, for example one you pasted into `src/theme/`. It runs the same checks offline and exits 1 on a blocking one, such as a theme that leaves out tokens the components read. `--check` exits 1 when the page is out of step, without writing.
  - **Already set up:** a step your project already has is listed as done. That covers the stylesheet imports in order (or the `angular.json` styles), the icon set's import and package, a provider reading `iconConfig` from the written `icons.ts`, and the marked head. A step the CLI can't confirm is still printed.
  - **Theme files stay together:** `fonts.ts` and `icons.ts` go beside an existing `theme.css` when you already keep them there, as the starters do in `src/theme/`. Otherwise they go beside your entry, as before.

### Patch Changes

- f346036: The Angular starter's `initial` bundle budget is 2 MB (warning) and 2.5 MB (error), up from 1.5 MB and 2 MB. An app made with `--with table,charts,blocks` comes to 1.63 MB, so its first `ng build` warned that it was over budget before you had written anything.
- 3c08275: The Angular starter's blocks demo marks each Hero button as an action, so they sit apart in a row as React's do, and its two sections sit in the page's column with its gap between them instead of flush. Hero's docs show the same pattern: mark each action, not a wrapper.
- 9bb7650: `uiorg theme` and `uiorg theme sync` warn when the app uses charts and the theme has no chart colours, as in exports from before 6.4. The charts then keep the default palette. Re-export from the 6.4 Theme Builder to fix it. The coverage line now says it counts the components' tokens, since chart colours were never in it.
- 36a590c: `uiorg theme`, and `uiorg create --theme --no-install`, no longer call the icon set installed when it is only listed in package.json. They say it needs installing, with the command.
- 585a874: `uiorg theme merge` now says plainly when one theme comes from an older Theme Builder than another, and to re-export it. It used to fail with an error that blamed theme.json.
- 3b36116: `uiorg theme` and `uiorg init` only say to restart your dev server or agent when they wrote something. A repeat run that changes nothing now says so.
- fb312d6: Fixes from the 6.4.0 release-candidate test.
  - `uiorg theme merge` rewrites a stale `icons.ts` the way `uiorg theme` does, so the merged folder no longer carries a React-typed `icons.ts` that svelte-check, vue-tsc and `ng build` reject.
  - `uiorg theme`'s stylesheet step lists the installed table, charts and blocks stylesheets after the component styles and before the theme. On the Angular CLI it moves an add-on sheet that `angular.json` already lists ahead of the theme.
  - With several `theme.css` files, `uiorg theme` writes into the one the app imports (from a module, a stylesheet, an HTML `<link>` or `angular.json`). When none or more than one is imported, it stops and asks for `--out` rather than writing into the shallowest, such as a `theme merge` folder left at the root.
  - `uiorg init`'s AGENTS.md rule 1 names the opt-in `-blocks`, `-charts` and `-table` packages as allowed imports.
  - The coverage line names the library it checked, a `--framework` that package.json doesn't list gets a warning, and the stylesheet scan skips the Angular CLI's `out-tsc`, `tmp` and `bazel-out`.
  - The charts READMEs install the library and `@ui-organized/tokens` with the charts package, since the setup imports both. The Angular README says what to do about the CLI's default bundle budget.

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
