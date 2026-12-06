---
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Tag's remove button is named "Remove" when you give it no `removeLabel`.

The button has an icon and no text, so without a `removeLabel` it had no accessible name: axe flagged it and a screen reader announced only "button". Naming what it removes, such as "Remove Design", is still better, so that a row of tags is not a row of identical Remove buttons.
