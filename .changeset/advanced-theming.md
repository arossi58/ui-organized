---
"@ui-organized/core": minor
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/table-core": minor
"@ui-organized/charts-core": minor
"@ui-organized/blocks-core": minor
"@ui-organized/cli": patch
---

A theme can now set its border width, popup radius and shadow. Six new tokens carry them, all optional: `--border-width`, `--radius-popup`, `--shadow-x`, `--shadow-y`, `--shadow-blur` and `--color-shadow`. A theme exported before this keeps working and keeps its look: the defaults ship in `@ui-organized/core`, and `--radius-popup` falls back to `--radius-interactive`.

Every hairline in the components, data table, charts and blocks reads `--border-width`, and every raised surface casts the one shadow. Select, Combobox, Dialog, DateField, Date Picker, Tour, Floating Panel, Banner, Cookie Consent and an elevated Card had shadows of their own and now share it, so they look slightly different under the default theme.

`resolveSemanticColors` in `@ui-organized/utils` takes `overrides`, which points any semantic color at a ramp step or a color of your own. Button labels and the chart scales still adjust to what you pick. `@ui-organized/tokens/theme-document` reads and writes the new settings.
