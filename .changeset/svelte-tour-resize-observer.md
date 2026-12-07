---
"@ui-organized/svelte": patch
---

Tour no longer raises "ResizeObserver loop completed with undelivered notifications" errors on `window` as it moves between steps. Nothing looked wrong on screen, but error trackers recorded each one, and Cypress fails a test on an uncaught error by default. The tour was replacing its document-height observer on every change to its state, about eight times a step; it now creates one each time the tour opens, as React and Vue do.
