# @ui-organized/cli

Apply a [UI Organized](https://uiorganized.com) theme bundle to a project — and
check it actually works.

```sh
npx @ui-organized/cli theme ~/Downloads/my-theme.zip
```

No install step, and no dependencies to download first. To start from a pre-made
theme, name it instead of a zip: `npx @ui-organized/cli theme soft`.

## What it's for

Copying four files out of a zip is `unzip && cp`; that doesn't need a tool. What
needs a tool is **validating at the moment you apply**, which only the design
system can do, because it's the only thing that knows its own contract.

Every one of these used to be silent — the build stayed green and the app looked
plausible while rendering the wrong thing:

| Check | What it catches |
| --- | --- |
| **Token coverage** | A theme that doesn't define everything the components read. Diffed against `token-contract.json`, which ships with `@ui-organized/core` and is generated from the component CSS. It's read through the library you have installed (React, Svelte, Vue or Angular), so it matches your version and can't drift. With `theme.json`, every combination of modes is checked: Light and Dark, or Acme · Dark and Globex · Light. **Blocks by default.** |
| **theme.css against theme.json** | A `theme.css` edited by hand, or a `theme.json` that no longer reads. `theme.css` is what's applied; the Figma plugin and `@ui-organized/react-vite` read `theme.json`, so the two drifting apart breaks one route or the other. A warning that names the differences. |
| **Inverse sections** | A two-mode `theme.css` with no `[data-tone="inverse"]` rules, exported before the Theme Builder wrote them. An inverse section then shows the default palette's other mode instead of yours. A warning: re-export the theme. |
| **Fonts named but not loadable** | `theme.css` copied, `fonts.ts` left behind. The head keeps loading the *previous* theme's typefaces, the new metrics apply over them, and it looks deliberate. |
| **Weights that don't exist** | A family that doesn't ship a weight the theme asks for. Google answers `200` and quietly omits the face, so only reading the returned `@font-face` rules reveals it — the browser then synthesises the weight, heavier and looser than a real cut. |
| **Cascade conflicts** | A `--type-font-*` declaration in your own CSS that will silently beat the theme. Loading the font doesn't fix this, and the symptom points at the wrong file. |

When it's done it prints the rest of the setup for your library: the stylesheet
imports in order (or, in an Angular CLI project, the `angular.json` `"styles"`
list), the `data-theme` attribute that pins your theme's default mode on the
page's `<html>`, the icon set to install and register, the icon provider with
your theme's settings, and the font links for your document head. A step your
project already has is listed under **Already set up** instead, but only when
the CLI can see it: the imports in that order, the icon set's import and
package, a file importing `iconConfig` from the `icons.ts` it wrote. Anything it
can't confirm is printed as a step.

`icons.ts` holds the icon provider's settings and imports nothing, so every
library takes it: the printed step imports its `iconConfig` into React's or
Svelte's `IconProvider`, binds its fields on Vue's (where `style` is
`icon-style`), or passes it to Angular's `provideIconConfig`. An `icons.ts` from
an older Theme Builder is brought up to date on the way in. The first ones
opened with an unused `import { IconProvider }`, a hard error under
`noUnusedLocals` (the Vite React template's default), and later ones typed the
config with an import from `@ui-organized/react`, which Svelte, Vue and Angular
apps can't compile. Either is rewritten with the same settings.

## Usage

```sh
uiorg theme <bundle>          # a .zip, or a folder you already unzipped
uiorg theme <name>            # a pre-made theme, see below
uiorg theme list              # what each pre-made theme looks like
uiorg theme <bundle> --check  # report only, write nothing
uiorg theme merge <a> <b> --group brand   # see "Themes with modes"
```

| Option | |
| --- | --- |
| `--out <dir>` | Where to write. Default: beside the `theme.css` the app imports, else `src/styles/`. With several and no single one imported, `theme` stops and asks for this |
| `--dry-run` | Alias for `--check` |
| `--force` | Apply despite blocking findings or uncommitted changes. The exit code is still 1 when a check blocked |
| `--offline` | Skip the Google Fonts weight verification |
| `--cwd <dir>` | Treat `<dir>` as the project root. At a monorepo root, point it at the app |
| `--framework <f>` | `react`, `svelte`, `vue` or `angular`, when package.json lists none or several |
| `--modes <list>` | Keep only these modes, as `group:mode`, comma-separated. See below |
| `--default <list>` | Each group's default mode, in the same form. See below |

Exit code is non-zero when a check blocks, so it works in CI. A finding marked
`✓` is a check that ran and passed; `!` is a warning, including a check that
couldn't run; `·` is context.

## Pre-made themes

Six themes ship with the CLI, so they need no export and no download. They work
in all four libraries:

| Name | |
| --- | --- |
| `default` | The look the library ships with |
| `soft` | Pill controls and diffuse shadows |
| `sharp` | Square corners and tight shadows |
| `brutalist` | Heavy borders and hard offset shadows |
| `compact` | Shorter controls for dense screens |
| `ink` | Black and white with serif headings |

```sh
uiorg theme brutalist                    # in a project you have
uiorg create my-app --theme brutalist    # as a new app's first theme
```

A name stands for that theme's Theme Builder export, so everything here applies
to it: the checks, the options, and the steps printed at the end. Naming another
one later replaces it. A zip or an unzipped theme with the same name in the
current folder wins; for a theme you want to change, pick its card in the
[Theme Builder](https://uiorganized.com/tools/theme-builder) and export it.

## Themes with modes

A theme can carry more than Light and Dark: high contrast, a denser layout for
touch, several brands. Each is a mode of a **group**, and each group is switched
by its own attribute, on `<html>` or on any element for that part of the page:

```html
<html data-brand="acme" data-density="default" data-theme="light">
```

A group without the attribute takes its default, or follows a media query such as
`(prefers-color-scheme: dark)` when the theme gives one. A brand can come in only
some colour modes; asked for one it lacks, it shows its nearest, so Globex in
Light only answers `data-theme="dark"` with its Light. `uiorg theme` lists a
theme's modes as it applies it, and prints the attributes in its next steps.

### Choosing modes

```sh
uiorg theme acme-globex-theme --modes brand:acme          # Acme alone
uiorg theme acme-globex-theme --modes theme:light,dark    # drop high contrast
uiorg theme acme-globex-theme --default brand:globex,theme:dark
```

`--modes` keeps the modes it names. A group it doesn't name keeps all of them, and
a group left with one mode is folded away: its values become the theme's, so
`--modes brand:acme` gives a plain Light/Dark theme, and `--modes brand:globex`
for a brand in Light only gives a Light theme. The colour group is the exception:
it stays even with one mode, because the inverse sections (`data-tone="inverse"`)
flip against it, so `--modes theme:dark` keeps a Color group of Dark alone. `--default` chooses the mode a
page gets without the attribute. A mode id only one group has needs no `group:`;
one two groups share has to say which.

Either flag rebuilds `theme.css` from the bundle's `theme.json`, so the bundle needs
one, and writes the `theme.json` and `fonts.ts` to match. Without them, `theme.css`
is copied as the bundle has it.

### Merging themes

Two themes exported separately, say one per brand, become one theme with a mode
for each:

```sh
uiorg theme merge acme-theme.zip globex-theme.zip --group brand
uiorg theme ./acme-globex-theme
```

The themes must have the same modes otherwise (both Light and Dark, say). Tokens
the themes share stay shared; the ones they differ in vary by the new group. It
writes a folder: `theme.json`, `theme.css`, a `fonts.ts` with every typeface any
mode uses, the first theme's `icons.ts` (icons can't differ by mode), and a README.

| Option | |
| --- | --- |
| `--group <id>` | The new group, which names its attribute: `brand` gives `data-brand`. Required |
| `--group-name <name>` | Its display name, in Figma and the Theme Builder. Default: the id, capitalised |
| `--names <list>` | One name per theme, in order: `--names Acme,Globex`. Each mode's id is its name in lower case. Default: each theme's own name |
| `--out <dir>` | The folder to write. Default: `./<ids>-theme` |
| `--force` | Write into a folder that isn't empty |
| `--check` | Report only, write nothing |

Multi-group stylesheets need browsers from 2021 on (`:is()` and `:not()` with
complex selectors). A Light/Dark theme's stylesheet is unchanged.

## Keep the page's head in step

A stylesheet can name a typeface but can't load one, and it can't choose the
mode a page starts in. Both live in your HTML. A page can hand them to the CLI
with two comments in its `<head>`:

```html
<head>
  <!-- uiorg:head -->
  <!-- /uiorg:head -->
</head>
```

Then `uiorg theme` writes the theme's font links between them, and the mode
attributes on `<html>` (`data-theme="light"`, or one attribute per group for a
theme with modes), as part of applying the theme. To do it for the theme the
project already has, say one pasted into `src/theme/` by hand:

```sh
uiorg theme sync          # write the page's head from the installed theme
uiorg theme sync --check  # exit 1 if it's out of step, write nothing
```

`sync` finds the theme where `uiorg theme` puts it, runs the same checks
offline, and exits 1 on a blocking one, so a theme that leaves out tokens stops
there with the reason. It is quiet when nothing changed. The starters run it
before `dev` and `build`, which is what makes pasting a theme the only step.

Without the markers, nothing in your HTML is touched, and the font links and
mode are printed as steps, as before.

## Start a new app

```sh
npm create @ui-organized@latest          # the same command, under the name npm create looks for
npx @ui-organized/cli create my-app --framework vue --with table
```

`uiorg create` writes a React, Svelte, Vue or Angular app with UI Organized set
up the way Get Started describes. The stylesheets are imported in order, Lucide
is registered, and the provider reads `icons.ts`. The page's head carries the
`uiorg:head` markers, and `dev` and `build` run `uiorg theme sync` first. The
Theme Builder's default export sits whole in `src/theme/`, and nothing outside
that folder depends on which theme it is. To change the theme, replace the
folder with another export, or run `uiorg theme <zip>` or `uiorg theme <name>`,
which reports every step as already set up.

On a terminal it asks for the folder, the library, the theme and the extras.
Anywhere else, pass `--framework`; the theme is `default` unless `--theme` says.

| Option | |
| --- | --- |
| `--framework <f>` | `react`, `svelte`, `vue` or `angular` |
| `--with <list>` | Extras: `table` (the data table), `charts`, `blocks` (page sections). Each brings its package, its stylesheet and a demo file in `src/extras/` |
| `--theme <theme>` | The theme to start with: a [pre-made one](#pre-made-themes) by name, or a Theme Builder export. Applied with `uiorg theme` |
| `--agents` | Set up AI agents in it, with `uiorg init` |
| `--no-install` | Write the files only. Otherwise it installs with the package manager that ran it |
| `-y`, `--yes` | Ask nothing |

The folder must be new or empty (a `.git` is fine). The app depends on the
`@ui-organized` versions this CLI was released with.

## Set up AI agents

```sh
npx @ui-organized/cli init
```

In a project using a UI Organized library — React, Svelte, Vue or Angular — this
detects which one and adds that library's rules to
`AGENTS.md` and `CLAUDE.md` and registers
[`@ui-organized/mcp`](https://github.com/arossi58/ui-organized/tree/main/packages/mcp)
in `.mcp.json`. It also sets up Cursor if there's a `.cursor/` directory, or if you
pass `--cursor`. Re-running updates its own section of `AGENTS.md` and
`CLAUDE.md` and its own entry in `.mcp.json`, keeping your other content and any
fields you added to that entry, such as `env`. The skill and the Cursor rules are
files it owns, so it replaces those. `--check` reports without writing.

The MCP server is pinned to the library version you have installed, since the two
release together, and set to answer for that library. Re-run init after upgrading
to move the pin. On 6.0.x it pins `@ui-organized/mcp@0.1.0`, which carries 6.0.0's
data: the server's own 6.0.0 was never published. In a monorepo, run it at the root: it reads the workspace packages
in `pnpm-workspace.yaml` or package.json `workspaces`, and writes the files at the
root, where your agent starts. It also installs a
`ui-organized-figma` skill (`.claude/skills/`, and a Cursor rule when Cursor is set
up) for building from a Figma link with Figma's own MCP server. A project with more than one
UI Organized library installed chooses with `--framework react|svelte|vue|angular`.

For an agent that designs, reviews and fixes UI as well, add
[`@ui-organized/agent`](https://github.com/arossi58/ui-organized/tree/main/packages/agent).

## What it won't assume

- **Where your files go.** `src/styles/theme.css` is one project's convention,
  not a standard. It looks for an existing `theme.css` first, falls back to a
  documented default, and takes `--out`. `fonts.ts` and `icons.ts` go beside
  your entry, unless you already keep them beside `theme.css`.
- **That overwriting is safe.** With uncommitted changes it refuses rather than
  overwrite work you can't `git diff` back. `--force` overrides.
- **Your bundler or framework.** Import sites differ, and your document head
  isn't ours to edit — so it prints the lines for your library and where they go,
  unless the page's `uiorg:head` markers say otherwise.
- **npm.** It reads your lockfile and suggests pnpm, Yarn or Bun commands to match.
- **That `unzip` is on your PATH.** The zip reader is built on Node's `zlib`,
  so it works the same on Windows.

Running it twice is a no-op, not a duplication.

## License

Apache-2.0
