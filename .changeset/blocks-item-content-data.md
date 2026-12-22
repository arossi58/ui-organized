---
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

LogoCloud and Wizard take each item's content as data, as React's do. Without an item slot, each logo's own `logo` and each step's own `content` is drawn, so Svelte's LogoCloud no longer throws when it has no `itemLogo`. Svelte draws a string as text or renders a snippet; Vue draws a string, a component or a VNode; Angular a string or a `TemplateRef`. An `itemLogo` / `#item-logo` / `uioLogoCloudItemLogo` (and the Wizard's step content) still draws them when given.
