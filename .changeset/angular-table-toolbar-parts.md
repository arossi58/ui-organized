---
"@ui-organized/angular-table": patch
---

The toolbar's controls are exported, so an Angular app can compose its own toolbar as React, Vue and Svelte apps can: `UioTableSearch`, `UioTableScrollButtons`, `UioTableActions`, `UioTableSortMenu`, `UioTableFilterAdd`, `UioTableExportMenu`, `UioTableViewOptions` and `UioTableSheetButton`. Each is written on an `<ng-container>` (`<ng-container uioTableSortMenu label="Order" />`) and renders exactly the elements React's does, with no host element of its own, so they go in any order with your own elements between them. Their inputs are React's props, less `className`; `UioTableSheetButton` takes the sheet it opens as `[sheet]`. `UioTableToolbar` is now built from the same parts, and renders what it did before.
