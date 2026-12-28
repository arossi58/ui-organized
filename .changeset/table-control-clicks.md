---
"@ui-organized/table-core": patch
"@ui-organized/vue-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/angular-table": patch
---

Clicking a row's own controls no longer opens the row (#281). In Svelte, Vue and Angular, a table with `detail` or `onRowClick` opened the row's details, or called `onRowClick`, for a click on the row's checkbox, its actions button or any other control in it, so the panel came up over whatever the control had just done. A click on a link, button, input, label or any element with a control role now belongs to that control alone, as it already did in React.

The rule now lives in table-core as `isRowActivationClick(event)`, which all four libraries use. Card mode was already right: there, only the card's title button opens it.
