---
"@ui-organized/tokens": minor
"@ui-organized/react-vite": minor
---

Themes with mode groups: one theme.json can now carry several brands, densities and colour modes (high contrast included), and every route from it to CSS reads them.

- **Mode groups.** A theme declares independent groups, such as Brand (Acme, Globex), Density (Default, Mobile) and Color (Light, Dark, High contrast), each switched by its own attribute: `data-brand`, `data-density`, `data-theme`. Set them on `<html>`, or on any element for that part of the page. A mode can also follow a media query, such as `(prefers-contrast: more)` or `(pointer: coarse)`, when the page sets no attribute.
- **theme.json format 2.** `$extensions["com.ui-organized.theme-builder"]` gains `version: 2`, `modeGroups` and `tokenModes`, and a category that varies by groups nests one level per group (`color.globex.dark.surface.base`). A theme with only Light and Dark is still written, and read, exactly as before.
- **`@ui-organized/tokens/theme-document`** reads format 2 (`readThemeDocument(json, { defaults, filter })`), writes its stylesheet, and adds `filterDocument` (keep some modes), `mergeThemeDocuments` (several themes become modes of one), `missingPerCombination`, `themeFontsFromDocument`, `modeSwitchSnippet` and `rebaseModes` (make another mode a group's default, every combination's values unchanged).
- **The stylesheet** puts the default combination on `:root`. A category that varies by one group keeps the Light/Dark layout. One that varies by several gets a block per combination, whose selectors find the right combination for any element that sets one of the attributes, however the others are set; this needs browsers from 2021 on (complex `:is()` and `:not()`). Inverse sections (`data-tone="inverse"`) keep working inside any brand.
- **`@ui-organized/react-vite`** builds themes with mode groups, takes a `defaults` option (`themePlugin({ defaults: { brand: "globex" } })`), and checks the token contract for each combination of modes rather than for all of them together. A theme whose dark mode lacks a token its light mode declares now fails the build and names the mode, where before it built and rendered that token in light.
