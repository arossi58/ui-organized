---
"@ui-organized/table-core": patch
"@ui-organized/react-table": patch
"@ui-organized/vue-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/angular-table": patch
---

DataTable virtualizes only when it has a height cap, and keeps the focused row rendered:

- Svelte's table no longer throws past 50 rows. It drives TanStack's `Virtualizer` from runes, so a changed row count or overscan reaches it (#279).
- Only a table with a `maxHeight`, the table's own or its viewport part's, virtualizes. An uncapped table renders every row plainly, with no virtualizer and no per-row measuring. Setting `virtual` on an uncapped table warns once in development (#282). A table whose height comes only from CSS no longer virtualizes: pass that height as `maxHeight` instead.
- The viewport part's `maxHeight` counts as a cap in all four. Angular's `uioTableViewport` takes the input too, and `uioDataTable`'s `virtual` is now unset by default instead of `true`.
- The row holding focus stays rendered while it is scrolled out of the window, so focus is not dropped on the page (#285).
