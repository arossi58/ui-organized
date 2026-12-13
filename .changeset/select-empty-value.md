---
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
---

Select: a controlled value of `""` now means nothing is chosen, as it already did in Angular. The placeholder shows in its own colour, and the native select keeps its empty option. Before, `""` counted as a chosen value with no label.
