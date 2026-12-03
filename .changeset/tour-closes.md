---
"@ui-organized/react": patch
---

Tour: closing a tour keeps it closed. Its close button, a `dismiss` action and Escape all closed it for an instant and then started it again on the same step, so a React tour could never be ended. The sync from `stepId` now acts only when the prop changes, not on the tour's own updates. A `skip` action also works now: it was passed to zag as a string its buttons do not handle, so it did nothing.
