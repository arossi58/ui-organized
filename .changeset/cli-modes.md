---
"@ui-organized/cli": minor
---

`uiorg theme` reads themes with mode groups (several brands, densities, high contrast), and `uiorg theme merge` makes one.

- **`--modes` and `--default`.** `uiorg theme acme-globex-theme --modes brand:acme` keeps the modes it names, and `--default brand:globex,theme:dark` chooses the mode a page gets without the attribute. Either rebuilds `theme.css` from the bundle's `theme.json`, and writes `theme.json` and `fonts.ts` to match. A group left with one mode is folded away, so keeping one brand gives a plain Light/Dark theme.
- **`uiorg theme merge <a> <b> --group brand`** turns separate exports into one theme with a mode each, and writes it as a folder to apply with `uiorg theme`.
- **Coverage per combination of modes.** With `theme.json` in the bundle, the token check runs for each combination (Light and Dark, or Acme · Dark and Globex · Light) instead of the stylesheet as a whole. The output lists the theme's modes, and its next steps show the attributes that switch them.
- **theme.css against theme.json.** A warning names the differences when the two disagree, such as a `theme.css` edited by hand, and when `theme.json` doesn't read.

Still no runtime dependencies: the theme reading is bundled in from `@ui-organized/tokens`.
