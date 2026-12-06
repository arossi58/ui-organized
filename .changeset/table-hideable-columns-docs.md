---
"@ui-organized/table-core": patch
"@ui-organized/react-table": patch
"@ui-organized/svelte-table": patch
"@ui-organized/vue-table": patch
"@ui-organized/angular-table": patch
---

`hideableColumns` is documented. It adds a Columns button to the toolbar, which opens a drawer listing the columns people can show or hide, with a grip to move each one when the table is `reorderable` and a width control when it is `resizable`. Its Reset puts visibility, order and widths back. It is off by default; leave a column out of the drawer with `meta.hideFromViewOptions`.

The `reorderable` docs no longer promise a "Reset column order" item in a Columns menu. The reset is the drawer's Reset, so it is there only with `hideableColumns`.
