---
"@ui-organized/table-core": patch
---

DataTable: the mouse wheel over a table scrolls the page again. A table wider than its container scrolls sideways, which made its viewport a scroll container, and with overscroll contained on both axes a vertical wheel over it went nowhere: the viewport had nothing to scroll down and the page was kept from taking it. Containment is now sideways only, so swiping along a wide table still never triggers the browser's back gesture. A table with `maxHeight` scrolls inside itself as before, and passes the scroll on to the page once it reaches its end.
