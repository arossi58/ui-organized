---
"@ui-organized/tokens": minor
"@ui-organized/react-vite": patch
---

`@ui-organized/tokens/theme-document`: one reader for a Theme Builder `theme.json` and one writer for its stylesheet.

- `readThemeDocument(json)` reads a theme into its modes and the CSS custom properties each one declares. `themeModelToCss(model)` and `themeDocumentToCss(json)` write the stylesheet: `:root`, the `[data-theme]` blocks, the system-preference fallback and the inverse-section rules.
- The Theme Builder's `theme.css` export and `@ui-organized/react-vite` now both write their stylesheet with it, so the two can no longer disagree. Neither output changes: a theme exports and builds byte for byte as before.
- The subpath is pure and DOM-free, so the CLI and the Figma plugin can read themes the same way. It is the groundwork for themes with more than two modes.
