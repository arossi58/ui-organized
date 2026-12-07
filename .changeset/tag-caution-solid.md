---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
"@ui-organized/core": patch
---

The solid caution Tag meets WCAG AA in dark mode. Its label measured 4.31:1 against the caution fill, under the 4.5:1 a 12px label needs. It now sits on a new token, `--color-status-caution-solid`, which is `candlelight.1800` in dark mode (5.76:1) and the same as `--color-status-caution` in light mode.

`--color-status-caution` itself is unchanged. It is also drawn straight onto dark surfaces, such as Toast's warning icon and border and Avatar's away dot, and a darker step there would have dropped below the 3:1 those need.

No theme has to define the new token. `token-contract.json` lists it under a new `optional` key, with the token the Tag falls back to, and leaves `tokens` as it was. So a theme exported before this release keeps building with `@ui-organized/react-vite` and keeps passing the CLI's coverage check, at any version of either, and its solid caution Tag keeps the fill it had. Re-export the theme from the Theme Builder to pick up the darker fill.
