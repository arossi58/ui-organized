# @ui-organized/react-vite

## 3.1.2

### Patch Changes

- Updated dependencies [eca40e7]
- Updated dependencies [85b7d59]
  - @ui-organized/tokens@3.8.0

## 3.1.1

### Patch Changes

- Updated dependencies [2875f23]
- Updated dependencies [ff1f490]
- Updated dependencies [90671da]
  - @ui-organized/tokens@3.7.0

## 3.1.0

### Minor Changes

- 7766c5f: Inverse sections: `data-tone="inverse"` gives an element the opposite of the page's mode, such as a dark band on a light page, with no JavaScript.
  - **Every theme stylesheet carries the rules.** `variables.css`, the Theme Builder's `theme.css`, the `@ui-organized/react-vite` plugin and `@ui-organized/export`'s CSS each add one block per mode after their mode blocks. It holds `color-scheme` and that mode's full colour map, under `:where(:root[data-theme="<other>"]) [data-tone="inverse"]`. The blocks weigh the same as `[data-theme]`, so a theme loaded after the tokens overrides their inverse rules by order, as it overrides their modes. A `system` theme adds a last block for a dark OS preference.
  - **The mode blocks themselves are unchanged**, so tools that look them up by selector still find them.
  - **Tone resolves against `<html>`'s `data-theme`** and doesn't nest. An element that sets `data-theme` itself keeps that mode inside an inverse section.
  - **`@ui-organized/tokens` exports the selector helpers:** `INVERSE_TONE`, `inverseToneSelector`, `inverseToneBlock`, `inverseToneBlocks`, `modeOverrideSelector` and `oppositeMode`. `modeOverrideSelector` is for a stylesheet that overrides a few colours per mode on top of a theme, such as a live brand.
  - **`@ui-organized/export`** adds the inverse blocks only when the document has both modes.
  - **The CLI warns** when a two-mode `theme.css` has no inverse rules, which means it was exported before them. Re-export it from the Theme Builder.

- f4c4b2d: Themes with mode groups: one theme.json can now carry several brands, densities and colour modes (high contrast included), and every route from it to CSS reads them.
  - **Mode groups.** A theme declares independent groups, such as Brand (Acme, Globex), Density (Default, Mobile) and Color (Light, Dark, High contrast), each switched by its own attribute: `data-brand`, `data-density`, `data-theme`. Set them on `<html>`, or on any element for that part of the page. A mode can also follow a media query, such as `(prefers-contrast: more)` or `(pointer: coarse)`, when the page sets no attribute.
  - **theme.json format 2.** `$extensions["com.ui-organized.theme-builder"]` gains `version: 2`, `modeGroups` and `tokenModes`, and a category that varies by groups nests one level per group (`color.globex.dark.surface.base`). A theme with only Light and Dark is still written, and read, exactly as before.
  - **`@ui-organized/tokens/theme-document`** reads format 2 (`readThemeDocument(json, { defaults, filter })`), writes its stylesheet, and adds `filterDocument` (keep some modes), `mergeThemeDocuments` (several themes become modes of one), `missingPerCombination`, `themeFontsFromDocument`, `modeSwitchSnippet` and `rebaseModes` (make another mode a group's default, every combination's values unchanged).
  - **The stylesheet** puts the default combination on `:root`. A category that varies by one group keeps the Light/Dark layout. One that varies by several gets a block per combination, whose selectors find the right combination for any element that sets one of the attributes, however the others are set; this needs browsers from 2021 on (complex `:is()` and `:not()`). Inverse sections (`data-tone="inverse"`) keep working inside any brand.
  - **`@ui-organized/react-vite`** builds themes with mode groups, takes a `defaults` option (`themePlugin({ defaults: { brand: "globex" } })`), and checks the token contract for each combination of modes rather than for all of them together. A theme whose dark mode lacks a token its light mode declares now fails the build and names the mode, where before it built and rendered that token in light.

### Patch Changes

- 61d98cd: `@ui-organized/tokens/theme-document`: one reader for a Theme Builder `theme.json` and one writer for its stylesheet.
  - `readThemeDocument(json)` reads a theme into its modes and the CSS custom properties each one declares. `themeModelToCss(model)` and `themeDocumentToCss(json)` write the stylesheet: `:root`, the `[data-theme]` blocks, the system-preference fallback and the inverse-section rules.
  - The Theme Builder's `theme.css` export and `@ui-organized/react-vite` now both write their stylesheet with it, so the two can no longer disagree. Neither output changes: a theme exports and builds byte for byte as before.
  - The subpath is pure and DOM-free, so the CLI and the Figma plugin can read themes the same way. It is the groundwork for themes with more than two modes.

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
  - @ui-organized/tokens@3.6.0

## 3.0.0

### Major Changes

- abddf1f: The plugin now builds the `theme.json` you export from the Theme Builder. 2.x read an older theme config format that the builder never wrote, so a real `theme.json` failed validation, and the 2.x output was missing tokens the components read, with every `--Button-*` token set to `transparent`. The CSS it writes now is the same `theme.css` the builder exports for that theme. Because it reads the token values rather than the builder's settings, a `theme.json` re-exported from Figma keeps every variable a designer edited there.

  The build now fails if the theme leaves out a token the components read, and the error names each missing token. The list comes from the token contract of the library you have installed.

  Editing `theme.json` during development now updates the page in place. 2.x reloaded the whole page. The theme is a real CSS module now, so a build includes it in your bundle's CSS.

  To upgrade:
  - **Config.** Point `themePlugin({ config })` at the `theme.json` from a Theme Builder export. A 2.x config now fails the build, and the error links to the Theme Builder. `config` defaults to `./theme.json`, and the new `defaultMode` option overrides the default mode saved in the theme.
  - **Import.** Change `import "virtual:@ui-organized/theme"` to `import "virtual:@ui-organized/theme.css"`. The old specifier still works, but it no longer has a default export.
  - **`ds-theme.css`.** The build no longer emits it as a separate file. The theme is in your bundle's CSS.
  - **Vite.** The peer range is now `>=5.1`.

  `themeJsonToCss(theme, { defaultMode })` does the same conversion as a plain function, for scripts and other bundlers. The plugin no longer depends on `@ui-organized/schema`.

### Patch Changes

- Updated dependencies [d77dcaa]
- Updated dependencies [abddf1f]
  - @ui-organized/tokens@3.5.1

## 2.2.4

### Patch Changes

- Updated dependencies [e6613d2]
- Updated dependencies
  - @ui-organized/tokens@3.5.0

## 2.2.3

### Patch Changes

- Updated dependencies [eea54c1]
  - @ui-organized/tokens@3.4.0

## 2.2.2

### Patch Changes

- Updated dependencies [7b759c8]
  - @ui-organized/tokens@3.3.0

## 2.2.1

### Patch Changes

- Updated dependencies [b616cc8]
  - @ui-organized/tokens@3.2.0

## 2.2.0

### Minor Changes

- 980ecf0: Styling updates

### Patch Changes

- Updated dependencies [980ecf0]
- Updated dependencies [67687e1]
  - @ui-organized/schema@3.1.0
  - @ui-organized/tokens@3.1.0

## 2.1.1

### Patch Changes

- Updated dependencies [7fa8db2]
  - @ui-organized/schema@3.0.0
  - @ui-organized/tokens@3.0.0

## 2.1.0

### Minor Changes

- c7949c8: Code and design parity for additional components

### Patch Changes

- Updated dependencies [c7949c8]
  - @ui-organized/schema@2.1.0
  - @ui-organized/tokens@2.1.0

## 2.0.0

### Major Changes

- Released as part of the unified ui-organized 2.0.0 line. Versions are aligned across the `@ui-organized/*` suite for the Ark UI migration; use matching 2.x versions of all `@ui-organized/*` packages together.

### Patch Changes

- Updated dependencies
  - @ui-organized/schema@2.0.0
  - @ui-organized/tokens@2.0.0

## 0.1.1

### Patch Changes

- Updated dependencies [a6391a4]
  - @ui-organized/schema@0.1.1
  - @ui-organized/tokens@0.1.1
