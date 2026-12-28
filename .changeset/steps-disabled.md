---
"@ui-organized/core": patch
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
"@ui-organized/react-blocks": patch
"@ui-organized/svelte-blocks": patch
"@ui-organized/vue-blocks": patch
"@ui-organized/angular-blocks": patch
---

A Steps item takes `disabled`: a step that can't be reached yet. Its trigger reads `aria-disabled="true"`, shows a not-allowed cursor and goes nowhere when pressed, but stays in the tab order and keeps announcing its state, which a `disabled` button would stop doing. Being markup, it is in a server render too.

A linear Wizard uses it for the steps ahead, so a server-rendered Wizard now marks them before any script runs (#252). It used to add `aria-disabled` to the indicator's triggers once mounted, so the server's HTML had none.
