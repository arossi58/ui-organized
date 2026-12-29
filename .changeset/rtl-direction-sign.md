---
"@ui-organized/core": patch
"@ui-organized/table-core": patch
"@ui-organized/blocks-core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Right-to-left styles follow the page's `dir` after a Vite 8 build (#287). The stylesheets used `:dir(rtl)`, which Lightning CSS, Vite 8's CSS minifier, rewrites for older browsers into a list of `:lang()`s. In an app built that way, mirrored chevrons, Sheet slides, Calendar range bands, DataTable's pinned-column shadows and the other rules followed the page's language: a page with `dir="rtl"` and no right-to-left `lang` stayed unmirrored, and one with `dir="ltr" lang="ar"` mirrored. Angular's own build kept `:dir()` and was unaffected.

The 22 rules now multiply by `--direction-sign`, which core's `base.css` sets to `1` or `-1` from the nearest `dir` attribute, and which every build leaves alone. It follows `dir` as `:dir()` did, a `dir="ltr"` island inside a right-to-left page included. The one difference: under `dir="auto"` these rules take the parent's direction instead of one read from the text. An app can multiply by `var(--direction-sign, 1)` in its own CSS for the same effect. Stylelint now bans `:dir()` in the library's stylesheets.

On 6.4 or earlier, set Vite's `build.cssTarget` to `["chrome120", "safari16.4", "firefox121"]` to keep `:dir()` as written.
