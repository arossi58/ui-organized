# Ink

Exported from the UI Organized Theme Builder. The DTCG tokens are the source of
truth; the other files are derived from them for code and Figma to consume.

Brand is custom `#6b6b6b` at shade `1400`. The neutral ramp, which
drives every surface, border and content color, is `grey`, tinted at a peak chroma of 0.032. Tinted
neutrals hold the untinted ramp's per-step lightness, giving up at most 0.02 at
the lightest steps where sRGB is too narrow to hold the tint otherwise, so no
token pair crosses a WCAG threshold.

The button label, primary fill states, link color and outline-button fills
were chosen to clear WCAG 2.x AA (4.5:1).

## Files

- **theme.json**: DTCG design tokens (the canonical config). `primitive.color`
  holds the full ramps of every color family this theme uses; `color.light` /
  `color.dark` are the semantic tokens, each **referencing** a primitive
  (`{primitive.color.…}`) or carrying a raw literal. Typography, spacing, radius,
  dimension and component aliases are theme-independent. Icon settings live under
  `$extensions["com.ui-organized.theme-builder"].icons`.
- **theme.css**: derived web stylesheet (CSS custom properties for both modes).
  Use this if you just want to drop the theme into a web app.
- **icons.ts**: `IconProvider` config. Icons are React context, not a CSS or
  Figma variable, so they are applied in code rather than through the tokens.
- **fonts.ts**: the typefaces this theme names, with the stylesheet URL that
  loads each one. `theme.css` can name a font but cannot efficiently fetch it,
  so loading is left to your document head.

## Quick start

Point the CLI at this bundle and it files everything where your project keeps
things, then tells you what's left to do:

```sh
npx @ui-organized/cli theme ink-theme.zip
```

No install step. Before writing anything it checks that this theme defines every
custom property the components read, that the typefaces below can actually load,
and that nothing in your own CSS will silently override them. Add `--dry-run`
to see the plan and the findings without touching your files.

In an app made with `npm create @ui-organized`, there is less still: replace
the app's `src/theme/` folder with this one and restart `dev`. Its `dev` and
`build` scripts write the fonts and default mode into the page for you.

The rest of this file is what the CLI does, in case you'd rather do it by hand.

## Use in code (web)

Install the library, then import the stylesheets **in this order** at your app
entry:

```ts
// src/main.tsx
import '@ui-organized/tokens/variables.css'  // 1. token baseline (optional)
import '@ui-organized/react/styles'          // 2. component styles
import './styles/theme.css'                  // 3. this export, after the baseline so it wins
import './index.css'                         // 4. your own layout, last
```

Order is load-bearing. `theme.css` and any baseline token stylesheet both
declare on `:root`, and `:root` vs `:root` is a specificity tie, decided by
source order. Import the theme earlier and the baseline silently wins.

This file is self-contained: it carries the resolved colors *and* the
theme-independent constants (`--dimension-*`, `--z-index-*`) the component
styles need, so `@ui-organized/tokens/variables.css` is optional. Add it *before*
`theme.css` if you also want the raw primitive ramps to reference directly.

### Modes

`:root` is **light**, which is what a page renders as before any `data-theme` is set. Switch modes by attribute; there is nothing to re-import:

```ts
document.documentElement.setAttribute('data-theme', 'light')  // or 'dark'
```

Pin the default in your HTML so the first frame paints correctly, before any
JavaScript runs:

```html
<html lang="en" data-theme="light">
```

Setting `data-theme` is a DOM mutation, so nothing re-renders on its own. Code
that reads resolved token values needs a `MutationObserver` on the attribute.

## Use the fonts (web)

This theme is set in **Lora** and **Inter**. **`theme.css` names those families but does
not load them**. Add these to your document `<head>`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap">
```

Without them the theme's sizes, weights and leading render in whatever fallback
the browser picks. The result can look intentional, so it's easy to miss.

The tags are deliberately *not* an `@import` inside `theme.css`. An `@import` is
invisible to the browser's preload scanner, so the font would sit behind a second
round trip. It would also hard-code a CDN into your tokens, which makes
self-hosting a matter of editing generated output after every re-export.
`fonts.ts` carries the same list as data if you'd rather generate the tags at
build time, or self-host the files and ignore these entirely.

> **Watch the cascade:** any `--type-font-*` declaration in a stylesheet imported
> *after* `theme.css` silently overrides these families. Loading the font does not
> fix that. Check your import order first if the typeface still looks wrong.

## Use the icons (code)

The icon libraries are *optional* peer dependencies: `@ui-organized/react`
imports none of them itself, so you install the one you chose and register it.
That is what keeps the other two out of your install and your bundle.

```sh
npm i lucide-react
```

```tsx
import '@ui-organized/react/icons/lucide'   // registers the icon set
import { IconProvider } from '@ui-organized/react'
import { iconConfig } from './icons'

<IconProvider {...iconConfig}>
  <App />
</IconProvider>
```

Both lines are required. Without the subpath import `<Icon>` renders nothing and
logs how to fix it; without the package installed the import itself fails.

`icons.ts` imports nothing, so Svelte, Vue and Angular take the same file: spread
it into Svelte's `<IconProvider>`, bind its fields on Vue's (`style` is
`icon-style` there), or pass it to Angular's `provideIconConfig(iconConfig)`. Each
library has its own icon package; `npx @ui-organized/cli theme` names yours.

## Use in Figma

Import **theme.json** with the **UI Organized - Theme Import** plugin. It creates
(or updates) four variable collections, plus a fifth, **Icons**, when dynamic
stroke scaling is on:

- **Primitives**: the used global colors from `primitive.color`.
- **Semantic**: `color.light` / `color.dark` as the collection's Light/Dark
  modes; each color is a Figma **alias** pointing at a Primitive, so re-skinning
  the brand/neutral re-flows everything.
- **Scale**: spacing, radius, fixed dimensions and component dimensions,
  including the shared `control-height` (sm/md/lg) that keeps buttons, inputs and
  selects aligned.
- **Typography**: font families, weights, sizes and line-heights.
- **Icons** (stroke scaling only): each icon size with its optically-corrected
  stroke weight (Figma can't compute strokes the way the `<Icon>` component
  does at runtime, so the plugin materialises them).

Re-running the import overwrites existing variables in place and adds new ones.
Icon library/style settings are otherwise metadata; apply them in code via
`icons.ts`.

The plugin's Export tab writes the variables back out as a `theme.json`. Loading
that into the Theme Builder restores the builder's settings, not individual
variables: it re-derives colors, spacing, radius and component sizes from those
settings, and tells you which values from the file it replaced. Keep the
exported file as your source if the Figma edits need to survive, and build it
with `@ui-organized/react-vite`, which reads its token values as they are.
