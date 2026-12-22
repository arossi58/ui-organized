---
"@ui-organized/angular-table": patch
---

The loading skeleton renders again: a table loading with no rows shows its eight skeleton rows, where it used to throw (`"ng-container" tags cannot be used as component hosts` in development, an `insertBefore` TypeError in production) and render nothing. Column footers render too: `footer` on a column now gives the table a `<tfoot class="data-table__foot">`, as in React, Vue and Svelte, through the new `UioTableFooter` part (`<tfoot uioTableFooter>`), which `uioDataTable` adds whenever a column defines a footer.
