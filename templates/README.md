# Starters

One starter app per library: `react`, `svelte`, `vue` and `angular`. Each is a
new project with UI Organized already set up the way Get Started describes, so
the person who takes one only has to bring a theme. `uiorg create` copies them
out (and the site's downloads and the `starters` branch are rendered from
them).

The promise each starter makes, and what the files here are arranged to keep:
**changing the theme touches `src/theme/` and nothing else.** Pasting a Theme
Builder export over that folder, or running `npx uiorg theme <zip>` or
`npx uiorg theme <name>`, restyles the whole app.

## How a starter is laid out

- `src/theme/` is the Theme Builder's default export, byte for byte. Nothing in
  the starter edits it, and everything reads from it: the entry imports
  `./theme/theme.css` and `./theme/icons`.
- The page's `<head>` has `<!-- uiorg:head -->` and `<!-- /uiorg:head -->`.
  `uiorg theme sync` writes the theme's font links and default mode between
  them, and the starter's `dev`, `build` and `start` scripts run it first. The
  committed page is already synced.
- `@ui-organized/cli` is a devDependency, so `npx uiorg` is the copy the
  project pinned.
- The code is in Get Started's style (single quotes, no semicolons), so the
  repo's prettier skips `templates/`.
- Layout classes are `site-*`. The design system already owns `app-*`
  (AppShell) and `page-*` (PageHeader).

## Extras

The repo copy has every extra switched on, so CI builds the superset; a
project gets only the extras asked for (`uiorg create --with table,charts,blocks`).
Each extra lives in its own files, and every line that reaches it from a
shared file sits between markers, alone on their lines:

```
// uiorg:with table          TS and JS
{/* uiorg:with table */}     JSX children
<!-- uiorg:with table -->    HTML, Svelte and Vue markup, Markdown
/* uiorg:with table */       CSS
…
// uiorg:end                 (or the same comment style)
```

`uiorg:with table,charts` keeps a block when either is asked for. Put a blank
line that separates a block from its neighbours inside the block, so leaving
it out leaves no gap behind. What a marker can't carry goes in `template.json`:
the extra's files, its packages, and for Angular its `angular.json` styles and
`allowedCommonJsDependencies`. `renderTemplate` in `packages/cli/src/template.ts`
reads both, and refuses a marker that names an extra `template.json` doesn't
declare.

## What checks them

| | |
|---|---|
| `node scripts/smoke-starters.mjs <framework>` (in `pnpm smoke`) | Builds each starter three times (as the repo has it, rendered with no extras, and on a pre-made theme), then reads the output and runs it in jsdom: the page is in step with `src/theme/`, every stylesheet arrives with the theme after the baseline, the fonts and mode reach the page, the icons draw, the mode switch works, and the extras appear only where kept. |
| `packages/cli/test/template.test.ts` | Renders every starter with every choice of extras, and fails if anything still names a package or file that was left out, or keeps a marker. |
| `apps/marketing/scripts/starter-theme.test.ts` | Each `src/theme/` equals the builder's default export. `pnpm generate:starter-theme` rewrites them; run `uiorg theme sync` in each starter afterwards. |
| `apps/marketing/src/docs/pages/getStartedSnippets.test.ts` | Each entry, and Angular's `app.config.ts` and `angular.json` styles, is Get Started's snippet with only the starter's differences. |
| `pnpm typecheck` | The React, Svelte and Vue starters' `typecheck` scripts; Angular's build type-checks. |

Change a starter's entry and Get Started together, as the examples already do.
