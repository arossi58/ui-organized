# @ui-organized/export

## 0.3.2

### Patch Changes

- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
  - @ui-organized/tokens@3.8.0
  - @ui-organized/resolver@0.1.9
  - @ui-organized/token-io@0.1.9

## 0.3.1

### Patch Changes

- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [90671da]
  - @ui-organized/tokens@3.7.0
  - @ui-organized/resolver@0.1.8
  - @ui-organized/token-io@0.1.8

## 0.3.0

### Minor Changes

- 7766c5f: Inverse sections: `data-tone="inverse"` gives an element the opposite of the page's mode, such as a dark band on a light page, with no JavaScript.
  - **Every theme stylesheet carries the rules.** `variables.css`, the Theme Builder's `theme.css`, the `@ui-organized/react-vite` plugin and `@ui-organized/export`'s CSS each add one block per mode after their mode blocks. It holds `color-scheme` and that mode's full colour map, under `:where(:root[data-theme="<other>"]) [data-tone="inverse"]`. The blocks weigh the same as `[data-theme]`, so a theme loaded after the tokens overrides their inverse rules by order, as it overrides their modes. A `system` theme adds a last block for a dark OS preference.
  - **The mode blocks themselves are unchanged**, so tools that look them up by selector still find them.
  - **Tone resolves against `<html>`'s `data-theme`** and doesn't nest. An element that sets `data-theme` itself keeps that mode inside an inverse section.
  - **`@ui-organized/tokens` exports the selector helpers:** `INVERSE_TONE`, `inverseToneSelector`, `inverseToneBlock`, `inverseToneBlocks`, `modeOverrideSelector` and `oppositeMode`. `modeOverrideSelector` is for a stylesheet that overrides a few colours per mode on top of a theme, such as a live brand.
  - **`@ui-organized/export`** adds the inverse blocks only when the document has both modes.
  - **The CLI warns** when a two-mode `theme.css` has no inverse rules, which means it was exported before them. Re-export it from the Theme Builder.

### Patch Changes

- Updated dependencies [eac425a]
- Updated dependencies [dd85153]
- Updated dependencies [8d35c6a]
- Updated dependencies [b50eb13]
- Updated dependencies [7766c5f]
- Updated dependencies [67a26fb]
- Updated dependencies [f6b3af2]
- Updated dependencies [7eba10e]
- Updated dependencies [b5607b0]
- Updated dependencies [61d98cd]
- Updated dependencies [f4c4b2d]
- Updated dependencies [87addec]
  - @ui-organized/tokens@3.6.0
  - @ui-organized/schema@4.0.0
  - @ui-organized/resolver@0.1.7
  - @ui-organized/token-io@0.1.7

## 0.2.3

### Patch Changes

- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
  - @ui-organized/tokens@3.5.1
  - @ui-organized/schema@3.1.1
  - @ui-organized/resolver@0.1.6
  - @ui-organized/token-io@0.1.6

## 0.2.2

### Patch Changes

- Updated dependencies [e6613d2]
- Updated dependencies
  - @ui-organized/tokens@3.5.0
  - @ui-organized/resolver@0.1.5
  - @ui-organized/token-io@0.1.5

## 0.2.1

### Patch Changes

- Updated dependencies [eea54c1]
  - @ui-organized/tokens@3.4.0

## 0.2.0

### Minor Changes

- 7b759c8: Fix theming setup: a generated theme is now complete by construction, and the library degrades gracefully when one isn't.

  **`@ui-organized/react`**
  - `@ui-organized/react/styles.css` now resolves. It was never an exports subpath, so the spelling most people type — and the one the Theme Builder's own instructions shipped — failed the build on the first line. Both `/styles` and `/styles.css` are exported, and both carry TypeScript types, so consumers no longer need a `declare module` shim.
  - Component styles reference the non-themeable layout constants with fallbacks (`var(--z-index-popover, 1000)`, `var(--dimension-06, 240px)`). A theme that omits them used to fail silently — green build, clean console, sidebar shrunk to fit its content and every portalled overlay stacking on DOM order alone.
  - Ships `token-contract.json`, importable as `@ui-organized/react/token-contract.json`: the generated list of all 122 custom properties the components consume but don't define. Derived from the component CSS, so it can't drift from the library — use it to check a theme is complete.

  **`@ui-organized/tokens`**
  - New typed exports `dimensionTokens`, `zIndexTokens` and `globalConstantVars()`. The z-index scale used to be a string literal appended to `variables.css` after the build, which made it unimportable — and that is precisely why theme generators dropped it. It is now a DTCG source file like every other token.

  **`@ui-organized/export`**
  - `exportCss` backfills the layout constants for any document that doesn't define them. A document that does keeps its own values.

### Patch Changes

- Updated dependencies [7b759c8]
  - @ui-organized/tokens@3.3.0

## 0.1.4

### Patch Changes

- @ui-organized/resolver@0.1.4
- @ui-organized/token-io@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies [980ecf0]
  - @ui-organized/schema@3.1.0
  - @ui-organized/resolver@0.1.3
  - @ui-organized/token-io@0.1.3

## 0.1.2

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/schema@3.0.0
  - @ui-organized/resolver@0.1.2
  - @ui-organized/token-io@0.1.2

## 0.1.1

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/schema@2.1.0
  - @ui-organized/resolver@0.1.1
  - @ui-organized/token-io@0.1.1
