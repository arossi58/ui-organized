---
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Clicking an indeterminate Checkbox leaves it indeterminate and unchecked until the page changes `indeterminate`, as React's and Vue's do (#308). The click is still reported to `checkedChange`, a bound `checked` and a form control. In Angular the dash stayed on screen while the input underneath was checked and sent; in Svelte the box became checked.
