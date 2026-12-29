---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

A ContextMenu opened through `open` or `defaultOpen`, rather than by a right-click or a long press, now opens from the start corner of its trigger area, as if the area had been right-clicked there: the top-left corner, or the top-right one under `dir="rtl"` (#363). It used to open focused but out of sight above the window in React, Svelte and Vue, and in the page's top-left corner in Angular. A right-click still opens the menu at the pointer. The corner is shared, in the new `@ui-organized/core/context-menu` entry.
