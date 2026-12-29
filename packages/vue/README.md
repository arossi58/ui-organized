# @ui-organized/vue

Vue component library for the **ui-organized** design system, built on
[Ark UI](https://ark-ui.com/) and themed entirely through design tokens
(CSS custom properties from [`@ui-organized/tokens`](https://www.npmjs.com/package/@ui-organized/tokens)).

Every component the React, Svelte and Angular libraries ship, rendering the same
DOM: one stylesheet, one set of class names, one token contract. A gate in this
repo renders every component in every library and diffs the markup, so
"same component" is asserted rather than intended.

## Install

```sh
npm install @ui-organized/vue @ui-organized/tokens
```

`vue` (>=3.5) is a peer dependency.

## Icons

Icon libraries are **optional** peers, and genuinely so: this package imports
none of them. Install the one you want and register it with a single import.

```sh
npm install @lucide/vue        # or @tabler/icons-vue, or @heroicons/vue
```

```ts
// once, near your app entry
import { registerIcons } from "@ui-organized/vue/icons/lucide";
import { ChevronDown, Search, X } from "@lucide/vue";

registerIcons({ ChevronDown, Search, X });
```

Names are the icon library's own, exactly as it publishes them: `search` and
`x` in Lucide, `x-mark` in Heroicons. Nothing is renamed, so a name belongs to
one library, and only the icons you register reach your bundle. The subpath
import alone is enough for the components' own icons (a dialog's close button,
a select's chevron), which follow whichever library is active.

```vue
<script setup>
import { Icon, IconProvider } from "@ui-organized/vue";
</script>

<template>
  <!-- icon-style, not style: Vue reserves `style` for inline CSS -->
  <IconProvider library="lucide" icon-style="outline">
    <Icon name="search" label="Search" />
  </IconProvider>
</template>
```

The subpath is the only module that touches `@lucide/vue`, so the two libraries
you didn't choose are never resolved — not at install, not at build. Forget the
import and `<Icon>` renders nothing and logs the line to add.

A name nobody registered renders nothing too, and logs which name, in
production as well. Names are the icon library's own. Coming from
`@ui-organized/react` 5.x's names, such as `settings` or `alert-triangle`? React's
README has [each of them in every library](../react/README.md#names-from-5x).

Prefer not to rely on import side effects? Pass the set explicitly:

```vue
<script setup>
import { lucideIcons } from "@ui-organized/vue/icons/lucide";
</script>

<template>
  <IconProvider library="lucide" :icons="lucideIcons">
</template>
```

You can also hand `<Icon>` a component directly, which needs no registration:

```vue
<script setup>
import { Rocket } from "@lucide/vue";
</script>

<template>
  <Icon :name="Rocket" label="Launch" />
</template>
```

## Usage

Import the stylesheets once, at your app entry, **in this order**:

```ts
// src/main.ts
import "@ui-organized/tokens/variables.css"; // 1. token baseline
import "@ui-organized/vue/styles.css"; // 2. component styles
import "./styles/theme.css"; // 3. your theme — last, so it wins
```

Every stylesheet the library ships, the token baseline included, sits in one
cascade layer, `ui-organized`. CSS outside any layer outranks every layer, so
your theme and your own rules beat the library's, whatever their specificity
and wherever they load. The order above is the natural one; nothing depends on
it.

That goes for page-wide resets too. Outside a layer, `a { color: inherit }` or
Tailwind 3's preflight would beat the components' own styles. Put a reset in a
layer ordered before the library's, and declare that order before any
stylesheet loads:

```css
@layer reset, ui-organized;

@layer reset {
  *, *::before, *::after { box-sizing: border-box; }
}
```

With Tailwind 4, declare `@layer theme, base, ui-organized, components, utilities;`
first instead, so its preflight sits below the library and its utilities above
it.

`@ui-organized/vue/styles` is exported as an alias of `/styles.css`, so either
spelling resolves.

Line 2 is optional. Each component imports its own stylesheet, and the package
imports the typography and base rules they share, so without it your bundle
carries only the components you use. `/styles.css` puts every component's
stylesheet in one file, for when you'd rather load them all up front.

```vue
<script setup>
import { Button } from "@ui-organized/vue";
</script>

<template>
  <Button intent="primary">Save</Button>
</template>
```

Events follow Vue's convention rather than React's — `@value-change`, `@remove` —
and the controllable ones support `v-model`: `<Select v-model="value" />`.
A multiple Select or Combobox takes its starting values as `defaultValue`, an array, as
React's does, or as `defaultValues`.

## Nuxt

Add the module. Each component imports its own stylesheet, and Nuxt's server
leaves dependencies to Node, which can't load a `.css` file, so without it
every page answers 500 with `Unknown file extension ".css"`.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@ui-organized/vue/nuxt"],
  css: [
    "@ui-organized/tokens/variables.css", // 1. token baseline
    "@ui-organized/vue/styles.css", // 2. component styles
    "~/assets/theme.css", // 3. your theme, last so it wins
  ],
});
```

The module adds `@ui-organized/vue` and `@ark-ui/vue` to `build.transpile`, so
Nuxt bundles them, and that covers `@ui-organized/vue-table`, `vue-charts` and
`vue-blocks` too. It does nothing else: the stylesheets go in `css`, in the
order above.

Register icons in a plugin, which runs on the server and in the browser, and
put `IconProvider` in `app.vue`, around `<NuxtPage />`:

```ts
// app/plugins/ui-organized.ts
import { registerIcons } from "@ui-organized/vue/icons/lucide";
import { ChevronDown, Search, X } from "@lucide/vue";

registerIcons({ ChevronDown, Search, X });

export default defineNuxtPlugin(() => {});
```

Versions 6.4 and earlier have no module. List the two packages yourself:

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  build: { transpile: ["@ui-organized/vue", "@ark-ui/vue"] },
});
```

Both are needed. With only the first, `nuxt dev` works, but the production
server can fail with `ERR_MODULE_NOT_FOUND` for a file in `@ark-ui/vue`.

## Theming

Components reference semantic _roles_ — `--color-surface-primary`,
`--color-interactive-primary-default` — never literal colors, so re-theming
means redefining those properties. The contract is shared with every other
library in the system, so a theme written once themes all four.

`token-contract.json` ships with this package: the complete, generated list of
every custom property the components consume but don't define. It's derived from
the component CSS itself, so it can't fall out of date with the library.

Light and dark ship together and are switched by attribute, not by re-import:

```ts
document.documentElement.setAttribute("data-theme", "dark");
```

Pin the default in your HTML (`<html data-theme="light">`) so the first frame
paints correctly, before any JavaScript runs.

Six pre-made themes work out of the box. This writes one into your project, and
`uiorg theme list` shows them all:

```bash
npx @ui-organized/cli theme soft
```

Full guide, including the three ways to produce a theme:
<https://uiorganized.com/docs/theming>.

## License

Apache-2.0
