---
"@ui-organized/react-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/vue-table": patch
"@ui-organized/angular-table": patch
---

DataTable: the horizontal scroll arrows now sit right after the search box, not at the end of the toolbar. They come before the spacer, so the spacer gives up the room when they appear, and the table's own controls on the right (actions, sort, filter, export, columns) no longer move. Without a search box, the arrows are the first thing in the toolbar. They still show only while columns are off the edge.
