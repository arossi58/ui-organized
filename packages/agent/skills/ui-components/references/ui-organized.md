# UI Organized

Four libraries, one system: `@ui-organized/react`, `svelte`, `vue` and `angular`
share styles, tokens and component names. Use the one the project installs.

## Look things up, in this order

1. **What fits the need?** Search the component index by purpose:
   `grep -i "upload" {{skills}}/ui-components/references/ui-organized-index.md`. It has
   one line per component: what it's for, and what to use instead. Don't read it whole.
2. **How do I use it?** The `ui-organized` MCP server's `get_component`. That's the
   real spec for the installed version: import, props, allowed values, usage and
   accessibility rules. A prop or value it doesn't list doesn't exist. Without the server,
   read that component's types in `node_modules/@ui-organized/<library>/dist`.
3. **Which token?** `{{design}} token "#1a73e8" background` finds the closest in this
   project's theme. `{{design}} token --name` gives a token's value in every mode.
   `search_tokens` on the MCP server explains what a family is for, but its answers
   are long, so prefer `get_token` when you know the name.

No MCP server in the profile? Suggest `npx @ui-organized/cli init`, which adds it
pinned to the installed version. Until then the same specs are at
`https://uiorganized.com/ai/<Component>.md` for React and `/ai/vue/<Component>.md` for
Vue (`svelte` and `angular` alike). The lists are `/llms.txt` and `/llms-vue.txt`. The site describes the
newest release, so check the installed types if they differ.

## Packages

| Package | Holds |
| --- | --- |
| `@ui-organized/<library>` | Components |
| `@ui-organized/<library>-blocks` | Page sections: hero, pricing, header, footer, and app blocks such as settings, auth and activity feeds |
| `@ui-organized/<library>-table` | Data table |
| `@ui-organized/<library>-charts` | Charts |
| `@ui-organized/tokens` | `variables.css`, every token |

The last three library packages are optional. If one would save building something
by hand and isn't installed, recommend it and ask before adding it.

## App screens

Arrange them with `ui-layout`, then build with these. Names marked b are in the blocks package.

| Part or screen | Use |
| --- | --- |
| Frame | `AppShell` with `AppHeader` and `Sidebar`. `scroll="main"` for panes, inside a parent of fixed height. Below 900px the sidebar becomes a sheet |
| Top of a page | `PageHeader`. A record's facts: `DescriptionList` |
| Collection | `ResourcePage` b around a `DataTable` or a list of `Item` |
| List and detail | `Splitter`, or a grid from `ui-layout`. `Listbox` for a list that's walked with arrows |
| Side panel | `Sheet`. For one that stays beside the page, a pane |
| Board, schedule, dashboard | `KanbanBoard` b, `EventCalendar` b, `DashboardPanel` b |
| Settings, steps, sign-in, chat | `SettingsSection` b, `Wizard` b, `AuthForm` b, `ChatPanel` b |
| Phone: side task | `Drawer` from the bottom |

There's no bottom tab bar in the library. If a phone layout needs one, say so before building it.

## Facts agents get wrong

- Emphasis on a Button is `intent` (`primary`, `secondary`, `tertiary`, `ghost`,
  `destructive`, …), not `variant`. Other components differ, so check each.
- An icon is the icon library's own name, or the icon component. It's never an
  element, and it has to be registered once with `registerIcons`, or nothing is drawn.
- Spacing steps count in 4px: `--spacing-space-04` is 16px, `-02` is 8px. There is
  no `--space-*`, and no `-100` scale.
- Type is by role: `--type-size-body-medium` with `--type-leading-body-medium`.
  Default body weight is 500.
- Layers: `--z-index-dialog`, `-popover`, `-tooltip`, `-toast`.
- `--grey-*`, `--brand-*` and the other palettes are raw material for themes.
  Interfaces use `--color-surface-*`, `--color-content-*`, `--color-border-*`,
  `--color-status-*` and `--color-interactive-*`.
- `--color-status-<x>-bg` pairs with `--color-status-<x>-content`.
- Text on a brand or destructive fill: let the component do it. Themes change
  whether that label is light or dark.

## Themes

A theme is a `theme.css` that sets the same token names to new values, so UI built
on tokens takes any theme with no edits. Modes are attributes on the page:
`data-theme="dark"`, and any others the theme adds, such as `data-brand`.

- Change how the product looks: edit the theme, or rebuild it in the Theme Builder
  (uiorganized.com/tools/theme-builder) and run `npx @ui-organized/cli theme <bundle>`.
- Never fix one screen's colour by hardcoding it. Either the wrong token is in use,
  or the theme is wrong everywhere.

## Extending it

Don't wrap, fork or re-declare a component to add a variant. If a design needs
something the system can't express, say what's missing and offer the closest thing
that exists.
