# @ui-organized/svelte

Svelte component library for the **ui-organized** design system, built on
[Ark UI](https://ark-ui.com/) and themed entirely through design tokens
(CSS custom properties from [`@ui-organized/tokens`](https://www.npmjs.com/package/@ui-organized/tokens)).

Every component the React, Vue and Angular libraries ship, rendering the same
DOM: one stylesheet, one set of class names, one token contract. A gate in
this repo renders every component in every library and diffs the markup, so
"same component" is asserted rather than intended.

## Install

```sh
npm install @ui-organized/svelte @ui-organized/tokens
```

`svelte` (>=5.20) is a peer dependency. The components are written with runes.

## Icons

Icon libraries are **optional** peers, and genuinely so: this package imports
none of them. Install the one you want and register it with a single import.

```sh
npm install @lucide/svelte        # or @tabler/icons-svelte
```

```ts
// once, near your app entry
import { registerIcons } from "@ui-organized/svelte/icons/lucide";
import { ChevronDown, Search, X } from "@lucide/svelte";

registerIcons({ ChevronDown, Search, X });
```

Names are the icon library's own, exactly as it publishes them: `circle-alert`
in Lucide, `alert-circle` in Tabler. Nothing is renamed, so a name belongs to
one library, and only the icons you register reach your bundle. The subpath
import alone is enough for the components' own icons (a dialog's close button,
a select's chevron), which follow whichever library is active.

There is no Heroicons adapter for Svelte, because Heroicons publishes no Svelte
components. To use it, build the set yourself and pass it as `icons` to
`IconProvider`.

```svelte
<script>
  import { Icon, IconProvider } from "@ui-organized/svelte";
</script>

<IconProvider library="lucide" style="outline">
  <Icon name="search" label="Search" />
</IconProvider>
```

The subpath is the only module that touches `@lucide/svelte`, so the library you
didn't choose is never resolved — not at install, not at build. Forget the import
and `<Icon>` renders nothing and logs the line to add.

A name nobody registered renders nothing too, and logs which name, in
production as well. Names are the icon library's own. Coming from
`@ui-organized/react` 5.x's names, such as `settings` or `alert-triangle`? React's
README has [each of them in every library](../react/README.md#names-from-5x).

Prefer not to rely on import side effects? Pass the set explicitly:

```svelte
<script>
  import { lucideIcons } from "@ui-organized/svelte/icons/lucide";
</script>

<IconProvider library="lucide" icons={lucideIcons}>
```

You can also hand `<Icon>` a component directly, which needs no registration:

```svelte
<script>
  import { Rocket } from "@lucide/svelte";
</script>

<Icon name={Rocket} label="Launch" />
```

## Usage

Import the stylesheets once, at your app entry, **in this order**:

```ts
// src/main.ts
import "@ui-organized/tokens/variables.css"; // 1. token baseline
import "@ui-organized/svelte/styles.css"; // 2. component styles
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

`@ui-organized/svelte/styles` is exported as an alias of `/styles.css`, so either
spelling resolves.

Line 2 is optional. Each component imports its own stylesheet, and the package
imports the typography and base rules they share, so without it your bundle
carries only the components you use. `/styles.css` puts every component's
stylesheet in one file, for when you'd rather load them all up front.

```svelte
<script>
  import { Button } from "@ui-organized/svelte";
</script>

<Button intent="primary">Save</Button>
```

Callback props keep React's names — `onValueChange`, `onRemove` — while the DOM
events an element passes through are Svelte 5's lowercase `onclick`, and two-way
props are bindable: `<Select bind:value />`.

`Tooltip` puts its children inside a button of its own. React and Vue make a
single element child the trigger by themselves, but a snippet can't be
inspected, so for a trigger that is already interactive, such as a Button or a
link, pass it through `asChild` and spread the trigger's props on it. Your own
handlers go through those props, so both run. A development build warns about a
Button left inside the wrapper.

```svelte
<Tooltip content="Copy link">
  {#snippet asChild(props)}
    <Button intent="ghost" {...props({ onclick: copy })}>Copy</Button>
  {/snippet}
</Tooltip>
```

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
