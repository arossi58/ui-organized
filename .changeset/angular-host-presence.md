---
"@ui-organized/angular": patch
---

An Angular DataTable no longer throws `NotFoundError` when it widens from cards back into a table. A part that takes itself out of the page while it has nothing to show (the filter chips row here; also FieldError, Icon and others) remembered the element after it, and the table removes its cards before the row comes back. It now leaves an empty comment in its place, which Angular never moves.
