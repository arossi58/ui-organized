---
"@ui-organized/tokens": minor
---

`setMode(group, mode)`, `getMode(group)` and `initModes()`: switch a theme's mode groups at runtime, one attribute per group on `<html>`.

- `setMode("brand", "globex")` sets `data-brand="globex"` and remembers the choice (`localStorage` key `ds-mode:brand`); `initModes()` restores every remembered group on the next visit.
- `setMode("density", null)` removes the attribute and forgets the choice, so the stylesheet decides: its default, or the mode a media query picks, with no script listening.
- The colour group is `theme`: `setMode("theme", "dark")` is `setTheme("dark")`, and its choice is still stored as `ds-theme`. `initTheme` and `setTheme("system")` keep following the OS as before.
