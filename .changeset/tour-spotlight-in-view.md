---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Tour leaves room for the spotlight when a step scrolls to its target. The scroll used to stop at the target's edge, so the outer 10px of the spotlight fell outside the window. Now the whole spotlight stays in view, whichever way the page scrolls.

`@ui-organized/core` adds `scrollTourTargetIntoView`, which the four libraries share.
