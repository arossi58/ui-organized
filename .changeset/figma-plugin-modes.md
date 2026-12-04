---
"@ui-organized/figma-plugin": minor
---

Themes with mode groups: several brands, a touch density, high contrast, as well as Light and Dark.

- **One Figma mode per combination.** Semantic gets a mode for each combination of the modes its colors vary by (`Acme · Light`, `Globex · Dark`), and Scale and Typography for the groups that move spacing, radius and type. A Light/Dark theme imports exactly as before.
- **Choose the modes to import.** A theme with mode groups shows each group's modes with a checkbox and the Figma modes each collection would get.
- **Plan limits are reported, not overwritten.** On a plan that allows fewer modes, Dark used to be written over Light. The import now adds modes in order, the default first, stops at the limit, and lists what it skipped.
- **Mode ids survive re-imports.** The plugin records which Figma mode is which combination, so frames pinned to a mode stay pinned, and a collection that starts varying by brand renames `Light` to `Acme · Light` instead of replacing it.
- **Export keeps the modes.** Each Figma mode maps back to its combination, and a mode you add yourself (`High contrast` beside Light and Dark) exports as a new mode.
- **The layout constants (`dimension/*`) are imported** into Scale. The preview listed them before, but the import never wrote them.
