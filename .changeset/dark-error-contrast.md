---
"@ui-organized/tokens": patch
"@ui-organized/utils": patch
"@ui-organized/blocks-core": patch
"@ui-organized/cli": patch
---

In dark mode, error text and the red label of a destructive Menu or ContextMenu item, ghost destructive Button and Chip now reach 4.5:1 on every surface. Both tokens, `--color-status-error-message` and `--color-interactive-destructive-default-ghost`, move to `crimson.900` (#ff5e54) in dark mode. Before, Attachment's error text stood at 2.63:1 on the page and a Menu's Delete item at 4.32:1. Light mode is unchanged. The contrast test now holds both pairs at AA for every brand and neutral, not only in high contrast.

The token stylesheet and every Theme Builder export now set `color-scheme` with each mode (`dark` on the default `:root`, `light` or `dark` on each `[data-theme]` block and inverse section). Scrollbars, form controls, autofill and native date pickers follow the theme, where before they stayed light on a dark page. The starters' `src/theme/` files carry both changes.

LinkPage's link details are no longer faded to 80%. Faded, they fell under 4.5:1 on any brand whose button label stands below about 5.9:1 on its fill.

Light-mode Tags with emphasis still fall short of 4.5:1. That gap is in the palette and is not changed here.
