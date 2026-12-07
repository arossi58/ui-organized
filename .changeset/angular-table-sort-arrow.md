---
"@ui-organized/angular-table": patch
---

A sorted column draws its arrow. The header sorted the rows and set `aria-sort`, but its icon stayed empty, and `ng serve` warned that no "sort-asc" icon was registered: the arrow was named with a plain string, which Angular reads as one of your icon set's own names.
