---
"@ui-organized/cli": minor
---

`uiorg theme sync` writes a theme's font links and mode into your page, and `uiorg theme` lists the setup steps you've already done instead of printing them again.

- **Head markers:** put `<!-- uiorg:head -->` and `<!-- /uiorg:head -->` inside your page's `<head>`. Between them, the CLI writes the theme's font links. On `<html>`, it sets the mode attributes: `data-theme`, or one attribute per group for a theme with modes. `uiorg theme` does this as part of applying a theme. Without the markers, your HTML is never touched.
- **`uiorg theme sync`:** does the same for the theme already in your project, for example one you pasted into `src/theme/`. It runs the same checks offline and exits 1 on a blocking one, such as a theme that leaves out tokens the components read. `--check` exits 1 when the page is out of step, without writing.
- **Already set up:** a step your project already has is listed as done. That covers the stylesheet imports in order (or the `angular.json` styles), the icon set's import and package, a provider reading `iconConfig` from the written `icons.ts`, and the marked head. A step the CLI can't confirm is still printed.
- **Theme files stay together:** `fonts.ts` and `icons.ts` go beside an existing `theme.css` when you already keep them there, as the starters do in `src/theme/`. Otherwise they go beside your entry, as before.
