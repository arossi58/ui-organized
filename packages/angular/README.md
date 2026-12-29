# @ui-organized/angular

Angular component library for the **ui-organized** design system, built on the
[Angular CDK](https://material.angular.dev/cdk/categories) and themed entirely
through design tokens (CSS custom properties from
[`@ui-organized/tokens`](https://www.npmjs.com/package/@ui-organized/tokens)).

Every component the React, Svelte and Vue libraries ship, rendering the same
DOM: one stylesheet, one set of class names, one token contract. A gate in
this repo renders every component in every library and diffs the markup, so
"same component" is asserted rather than intended.

Ark UI has no Angular package, so the overlays here are built on the CDK's
overlay and portal primitives rather than on Zag state machines. Same rendered
result, different engine underneath.

## Install

```sh
npm install @ui-organized/angular @ui-organized/tokens @angular/cdk @angular/forms
```

`@angular/core`, `@angular/common`, `@angular/forms` and `@angular/cdk` (>=21)
are peer dependencies. Every component is standalone — there is no NgModule to
import.

### If you build with Vite rather than the Angular CLI

`@angular/cdk/overlay-prebuilt.css` is exported under the `style` condition
alone. Angular's own builder applies it; Vite does not by default, and the error
it raises — "No known conditions for ./overlay-prebuilt.css" — reads like a
broken import rather than a missing resolve condition. Naming any condition
replaces Vite's whole default list, so restore it alongside:

```js
// vite.config.js
export default {
  resolve: { conditions: ["style", "module", "browser", "development|production"] },
  esbuild: {
    tsconfigRaw: {
      compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false },
    },
  },
};
```

The `esbuild` block is not optional either. Angular's decorators need
`experimentalDecorators`, and with `useDefineForClassFields` on, a decorated
field's initializer overwrites what the decorator installed, so every component
silently loses its inputs. Without a compiler plugin Vite also runs Angular in
JIT mode, so `import "@angular/compiler";` must be the first line of `main.ts`.

## Icons

Icon packs are **optional** peers, and genuinely so: this package imports none of
them. Install the one you want and register it with a single import.

```sh
npm install @ng-icons/lucide        # or @ng-icons/tabler-icons, or @ng-icons/heroicons
```

```ts
// once, near your app entry
import { registerIcons } from "@ui-organized/angular/icons/lucide";
import { lucideChevronDown, lucideSearch, lucideX } from "@ng-icons/lucide";

registerIcons({ lucideChevronDown, lucideSearch, lucideX });
```

Names are the icon library's own, exactly as it publishes them: `search` and
`x` in Lucide, `x-mark` in Heroicons. Nothing is renamed, so a name belongs to
one library, and only the icons you register reach your bundle. The subpath
import alone is enough for the components' own icons (a dialog's close button,
a select's chevron), which follow whichever library is active.

```ts
import { provideIconConfig } from "@ui-organized/angular";

bootstrapApplication(App, {
  providers: [provideIconConfig({ library: "lucide", style: "outline" })],
});
```

```html
<span uioIcon name="search" label="Search"></span>
```

The subpath is the only module that touches `@ng-icons/lucide`, so the two packs
you didn't choose are never resolved — not at install, not at build. Forget the
import and the icon renders nothing and logs the line to add.

A name nobody registered renders nothing too, and logs which name, in
production as well. Names are the icon library's own. Coming from
`@ui-organized/react` 5.x's names, such as `settings` or `alert-triangle`? React's
README has [each of them in every library](../react/README.md#names-from-5x).

`provideIconConfig` accepts a signal as well as a plain object, so a theme
switcher flipping `style` to `"solid"` re-renders every icon below it:

```ts
providers: [provideIconConfig(computed(() => ({ library: "lucide", style: iconStyle() })))];
```

## Usage

Import the stylesheets once, at your app entry, **in this order**:

```ts
// src/main.ts
import "@ui-organized/tokens/variables.css"; // 1. token baseline
import "@angular/cdk/overlay-prebuilt.css"; // 2. the CDK's overlay pane
import "@ui-organized/angular/styles"; // 3. component styles
import "@ui-organized/angular/overlay.css"; // 4. overlay stacking
import "./styles/theme.css"; // 5. your theme — last, so it wins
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
it. `overlay.css` is the one stylesheet outside the layer, because its rule has to
beat the CDK's own, so keep it after `overlay-prebuilt.css`.

The two overlay sheets are this library's only extra. The CDK renders every
dialog, popover and menu into a container it positions itself, and
`overlay-prebuilt.css` is what lays that container out; skip it and overlays
render unpositioned. `overlay.css` then stacks the container on the design
system's z-index scale, so overlays land above the page the way they do in the
other three libraries.

On the Angular CLI, list the same five files in the `styles` array of
`angular.json`, in the same order, instead of importing them from `main.ts`.

Most components are **attribute directives** on your own element, so the tag
stays yours:

```html
<button uioButton intent="primary">Save</button> <span uioTag variant="success">Active</span>
```

The overlays own their host instead, because they project content into a surface
they control:

```html
<uio-dialog [(open)]="open">
  <button uioDialogTrigger>Open</button>
  <h2 uioDialogTitle>Title</h2>
</uio-dialog>
```

Form controls implement `ControlValueAccessor`, so `[(ngModel)]` and
`[formControl]` work without a wrapper.

Outputs are React's callbacks without the `on`: `onValueChange` is
`(valueChange)`, `onRemove` is `(remove)`. Angular cannot tell whether an output
has a listener, so where React shows a control because a callback is given,
Angular asks for an input as well: a Tag or Chip renders its remove button for
`[removable]="true"`, and `(remove)` alone renders none.

```html
<span uioTag removable removeLabel="Remove Design" (remove)="drop('design')">Design</span>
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
