# @ui-organized/create

Start a new app with [UI Organized](https://uiorganized.com) already set up.

```bash
npm create @ui-organized@latest
```

It asks for a folder, a library (React, Svelte, Vue or Angular), a theme and the extras you want, then
writes the app and installs it. The app is set up the way
[Get Started](https://uiorganized.com/docs/get-started) describes: every stylesheet in order,
an icon set registered, fonts and the default mode on the page.

Your theme lives in `src/theme/`. To change it, export one from the
[Theme Builder](https://uiorganized.com/tools/theme-builder) and replace that folder, or run
`npx uiorg theme ~/Downloads/my-theme.zip`. Pre-made themes go by name: `npx uiorg theme soft`.
Nothing else needs editing.

## Options

Pass them after `--` with npm, or directly with pnpm, yarn and bun:

```bash
npm create @ui-organized@latest my-app -- --framework vue --theme soft --with table,charts
pnpm create @ui-organized my-app --framework react
```

| Option            |                                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `--framework <f>` | `react`, `svelte`, `vue` or `angular`                                                                                                    |
| `--with <list>`   | Extras: `table`, `charts`, `blocks`                                                                                                      |
| `--theme <theme>` | A pre-made theme by name (`default`, `soft`, `sharp`, `brutalist`, `compact`, `ink`), or a Theme Builder export (a `.zip` or its folder) |
| `--agents`        | Set up AI coding agents too (`uiorg init`)                                                                                               |
| `--no-install`    | Write the files only                                                                                                                     |
| `-y`, `--yes`     | Ask nothing: `my-app`, the default theme unless `--theme` says, and only the extras `--with` names                                       |

This is `uiorg create` from [`@ui-organized/cli`](https://www.npmjs.com/package/@ui-organized/cli),
under the name `npm create` looks for.
