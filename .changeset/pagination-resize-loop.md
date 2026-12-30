---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Pagination no longer reports "ResizeObserver loop completed with undelivered notifications" when its room changes, such as when the window is resized (#382). It fitted its row inside the browser's resize callback, and switching to the compact form resized the element the browser was still reporting on. All four libraries did this: Angular passed the error to its error handler, so error trackers recorded it, and Safari raises it as an uncaught error. The row is now fitted in the next animation frame, once however many resizes arrive before it. Core exports the helper all four use, `observePaginationFit`.
