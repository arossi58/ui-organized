# @ui-organized/react

React component library for the **ui-organized** design system, built on
[Ark UI](https://ark-ui.com/) and themed entirely through design tokens
(CSS custom properties from [`@ui-organized/tokens`](https://www.npmjs.com/package/@ui-organized/tokens)).

## Install

```sh
npm install @ui-organized/react @ui-organized/tokens
```

`react` and `react-dom` (>=18) are peer dependencies.

## Icons

Icon libraries are **optional** peers, and genuinely so: this package imports
none of them. Install the one you want and register it with a single import.

```sh
npm install lucide-react        # or @tabler/icons-react, or @heroicons/react
```

```ts
// once, near your app entry
import { registerIcons } from "@ui-organized/react/icons/lucide";
import { ChevronDown, Search, X } from "lucide-react";

registerIcons({ ChevronDown, Search, X });
```

Names are the icon library's own, exactly as it publishes them: `search` and
`x` in Lucide, `x-mark` in Heroicons. Nothing is renamed, so a name belongs to
one library, and only the icons you register reach your bundle. The subpath
import alone is enough for the components' own icons (a dialog's close button,
a select's chevron), which follow whichever library is active.

```tsx
import { Icon, IconProvider } from "@ui-organized/react";

<IconProvider library="lucide" style="outline">
  <Icon name="search" label="Search" />
</IconProvider>
```

The subpath is the only module that touches `lucide-react`, so the two libraries
you didn't choose are never resolved — not at install, not at build. Forget the
import and `<Icon>` renders nothing and logs the line to add. A name nobody
registered renders nothing too, and logs which name, in production as well.

Prefer not to rely on import side effects? Pass the set explicitly:

```tsx
import { lucideIcons } from "@ui-organized/react/icons/lucide";

<IconProvider library="lucide" icons={lucideIcons}>
```

You can also hand `<Icon>` a component directly, which needs no registration:

```tsx
import { Rocket } from "lucide-react";

<Icon name={Rocket} label="Launch" />
```

### Names from 5.x

Before 6.0.0, `<Icon name>` and every `icon` prop took the design system's own
names, translated into each library. Now a name is the icon library's own, so an
old name the library spells differently renders nothing. Here is each of the 60
old names as each library spells it, which is also the name to register it under:
`registerIcons({ TriangleAlert })` registers `triangle-alert`. The names are the
same in React, Vue, Svelte and Angular.

<details>
<summary>The 60 names from 5.x</summary>

| 5.x | Lucide | Tabler | Heroicons |
| --- | --- | --- | --- |
| `chevron-down` | `chevron-down` | `chevron-down` | `chevron-down` |
| `chevron-up` | `chevron-up` | `chevron-up` | `chevron-up` |
| `chevron-left` | `chevron-left` | `chevron-left` | `chevron-left` |
| `chevron-right` | `chevron-right` | `chevron-right` | `chevron-right` |
| `arrow-left` | `arrow-left` | `arrow-left` | `arrow-left` |
| `arrow-right` | `arrow-right` | `arrow-right` | `arrow-right` |
| `arrow-up` | `arrow-up` | `arrow-up` | `arrow-up` |
| `arrow-down` | `arrow-down` | `arrow-down` | `arrow-down` |
| `external-link` | `external-link` | `external-link` | `arrow-top-right-on-square` |
| `close` | `x` | `x` | `x-mark` |
| `check` | `check` | `check` | `check` |
| `plus` | `plus` | `plus` | `plus` |
| `minus` | `minus` | `minus` | `minus` |
| `copy` | `copy` | `copy` | `document-duplicate` |
| `edit` | `pencil` | `pencil` | `pencil` |
| `trash` | `trash-2` | `trash` | `trash` |
| `download` | `download` | `download` | `arrow-down-tray` |
| `upload` | `upload` | `upload` | `arrow-up-tray` |
| `refresh` | `refresh-cw` | `refresh` | `arrow-path` |
| `undo` | `undo-2` | `arrow-back-up` | `arrow-uturn-left` |
| `redo` | `redo-2` | `arrow-forward-up` | `arrow-uturn-right` |
| `sort-asc` | `arrow-up-a-z` | `sort-ascending` | `bars-arrow-up` |
| `sort-desc` | `arrow-down-a-z` | `sort-descending` | `bars-arrow-down` |
| `sort` | `list-filter` | `arrows-sort` | `bars-arrow-down` |
| `filter` | `filter` | `filter` | `funnel` |
| `check-circle` | `circle-check-big` | `circle-check` | `check-circle` |
| `alert-circle` | `circle-alert` | `alert-circle` | `exclamation-circle` |
| `alert-triangle` | `triangle-alert` | `alert-triangle` | `exclamation-triangle` |
| `info` | `info` | `info-circle` | `information-circle` |
| `loader` | `loader-circle` | `loader-2` | `arrow-path` |
| `search` | `search` | `search` | `magnifying-glass` |
| `eye` | `eye` | `eye` | `eye` |
| `eye-off` | `eye-off` | `eye-off` | `eye-slash` |
| `bookmark` | `bookmark` | `bookmark` | `bookmark` |
| `star` | `star` | `star` | `star` |
| `heart` | `heart` | `heart` | `heart` |
| `tag` | `tag` | `tag` | `tag` |
| `menu` | `menu` | `menu-2` | `bars-3` |
| `grid` | `grid-2x2` | `layout-grid` | `squares-2x2` |
| `list` | `list` | `list` | `list-bullet` |
| `file` | `file` | `file` | `document` |
| `folder` | `folder` | `folder` | `folder` |
| `play` | `play` | `player-play` | `play` |
| `pause` | `pause` | `player-pause` | `pause` |
| `user` | `user` | `user` | `user` |
| `users` | `users` | `users` | `users` |
| `lock` | `lock` | `lock` | `lock-closed` |
| `unlock` | `lock-open` | `lock-open` | `lock-open` |
| `mail` | `mail` | `mail` | `envelope` |
| `phone` | `phone` | `phone` | `phone` |
| `settings` | `settings` | `settings` | `cog-6-tooth` |
| `home` | `house` | `home` | `home` |
| `calendar` | `calendar` | `calendar` | `calendar` |
| `clock` | `clock` | `clock` | `clock` |
| `pipette` | `pipette` | `color-picker` | `eye-dropper` |
| `rotate-cw` | `rotate-cw` | `rotate-clockwise` | `arrow-path` |
| `rotate-ccw` | `rotate-ccw` | `rotate` | `arrow-uturn-left` |
| `sun` | `sun` | `sun` | `sun` |
| `moon` | `moon` | `moon` | `moon` |
| `monitor` | `monitor` | `device-desktop` | `computer-desktop` |

</details>

Lucide's are its current names. An older export of the same icon registers under
its own spelling: `AlertTriangle` registers `alert-triangle`, which works as long
as `name` spells it the same way.

## Usage

Import the stylesheets once, at your app entry, **in this order**:

```ts
// src/main.tsx
import "@ui-organized/tokens/variables.css";  // 1. token baseline
import "@ui-organized/react/styles";          // 2. component styles
import "./styles/theme.css";                  // 3. your theme — last, so it wins
```

Order is load-bearing. A theme and the baseline both declare on `:root`, and
`:root` vs `:root` is a specificity tie — decided by source order. Import the
theme earlier and the baseline silently wins.

`@ui-organized/react/styles.css` is exported as an alias of `/styles`, so either
spelling resolves. Both carry TypeScript types, so neither needs a
`declare module` shim in your project.

```tsx
import { Button } from "@ui-organized/react";

export function Example() {
  return <Button intent="primary">Save</Button>;
}
```

## Theming

Components reference semantic *roles* — `--color-surface-primary`,
`--color-interactive-primary-default` — never literal colors, so re-theming
means redefining those properties.

`token-contract.json` ships with this package: the complete, generated list of
every custom property the components consume but don't define. It's derived from
the component CSS itself, so it can't fall out of date with the library.

Light and dark ship together and are switched by attribute, not by re-import:

```ts
document.documentElement.setAttribute("data-theme", "dark");
```

Pin the default in your HTML (`<html data-theme="light">`) so the first frame
paints correctly, before any JavaScript runs.

Full guide, including the three ways to produce a theme:
<https://uiorganized.com/docs/theming>.

## License

Apache-2.0
