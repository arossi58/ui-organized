---
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Pricing, FAQ, LogoCloud, Testimonials, ComparisonTable and HeaderNav, which completes the sixteen blocks in Svelte, Vue and Angular. Each renders React's markup and behaves the same: the period switch, the accordion, the carousel, the marquee and its pause button, and HeaderNav's panels and menu sheet.

- **State:** Svelte binds `period` and `open` (`bind:period`), Vue takes `v-model:period` and `v-model:open`, and Angular `[(period)]` and `[(open)]`. Each also reports changes (`onPeriodChange`, `@period-change`, `(periodChange)`), and Pricing reports a chosen tier.
- **Per-item content:** a logo comes in through `itemLogo` (Svelte), `#item-logo="{ item }"` (Vue) or `ng-template uioLogoCloudItemLogo` (Angular), and is drawn in every copy a marquee makes.
- **Router links:** as in the first ten blocks, plus `ng-template uioHeaderNavLink` for Angular's bar links.
