---
"@ui-organized/react-table": patch
"@ui-organized/angular-table": patch
---

A row's checkbox and actions button are now the same elements for as long as the row is showing.

- **The first click works** (#280). In React, the first press on a row's checkbox or actions button did nothing once the table had measured its cells: the press re-rendered the row with a rebuilt column, which replaced the control under the pointer, so the release landed on a new one.
- **Focus survives a data refresh** (#270). In React and Angular, replacing `data` with equal rows, as polling or a refetch does, recreated every row's controls and dropped a keyboard user's focus to the page.

The table builds its selection and actions columns from renderers that never change, and Angular builds the two columns once rather than whenever any option changes. In React, a row now also re-renders when its column definitions change, so a column you rebuild with a new `cell` shows at once.
