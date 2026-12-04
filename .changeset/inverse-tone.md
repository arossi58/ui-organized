---
"@ui-organized/tokens": minor
"@ui-organized/react-vite": minor
"@ui-organized/export": minor
"@ui-organized/cli": minor
---

Inverse sections: `data-tone="inverse"` gives an element the opposite of the page's mode, such as a dark band on a light page, with no JavaScript.

- **Every theme stylesheet carries the rules.** `variables.css`, the Theme Builder's `theme.css`, the `@ui-organized/react-vite` plugin and `@ui-organized/export`'s CSS each add one block per mode after their mode blocks. It holds `color-scheme` and that mode's full colour map, under `:where(:root[data-theme="<other>"]) [data-tone="inverse"]`. The blocks weigh the same as `[data-theme]`, so a theme loaded after the tokens overrides their inverse rules by order, as it overrides their modes. A `system` theme adds a last block for a dark OS preference.
- **The mode blocks themselves are unchanged**, so tools that look them up by selector still find them.
- **Tone resolves against `<html>`'s `data-theme`** and doesn't nest. An element that sets `data-theme` itself keeps that mode inside an inverse section.
- **`@ui-organized/tokens` exports the selector helpers:** `INVERSE_TONE`, `inverseToneSelector`, `inverseToneBlock`, `inverseToneBlocks`, `modeOverrideSelector` and `oppositeMode`. `modeOverrideSelector` is for a stylesheet that overrides a few colours per mode on top of a theme, such as a live brand.
- **`@ui-organized/export`** adds the inverse blocks only when the document has both modes.
- **The CLI warns** when a two-mode `theme.css` has no inverse rules, which means it was exported before them. Re-export it from the Theme Builder.
