---
"@ui-organized/angular-table": patch
---

Opening the Columns drawer in Angular moves focus into it on a slow page too. The drawer kept trying for only three frames, so when the page was busy and the drawer showed later than that, focus stayed on the Columns button. It now keeps trying each frame for up to a second, while the drawer is open and until focus is inside it.
