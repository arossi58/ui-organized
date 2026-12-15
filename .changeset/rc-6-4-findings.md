---
"@ui-organized/cli": patch
"@ui-organized/react-charts": patch
"@ui-organized/svelte-charts": patch
"@ui-organized/vue-charts": patch
"@ui-organized/angular-charts": patch
---

Fixes from the 6.4.0 release-candidate test.

- `uiorg theme merge` rewrites a stale `icons.ts` the way `uiorg theme` does, so the merged folder no longer carries a React-typed `icons.ts` that svelte-check, vue-tsc and `ng build` reject.
- `uiorg theme`'s stylesheet step lists the installed table, charts and blocks stylesheets after the component styles and before the theme. On the Angular CLI it moves an add-on sheet that `angular.json` already lists ahead of the theme.
- With several `theme.css` files, `uiorg theme` writes into the one the app imports (from a module, a stylesheet, an HTML `<link>` or `angular.json`). When none or more than one is imported, it stops and asks for `--out` rather than writing into the shallowest, such as a `theme merge` folder left at the root.
- `uiorg init`'s AGENTS.md rule 1 names the opt-in `-blocks`, `-charts` and `-table` packages as allowed imports.
- The coverage line names the library it checked, a `--framework` that package.json doesn't list gets a warning, and the stylesheet scan skips the Angular CLI's `out-tsc`, `tmp` and `bazel-out`.
- The charts READMEs install the library and `@ui-organized/tokens` with the charts package, since the setup imports both. The Angular README says what to do about the CLI's default bundle budget.
