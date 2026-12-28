---
"@ui-organized/angular": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
---

Angular's toasts follow the same timing and focus rules as the other three libraries, which are Zag's:

- The pointer or focus anywhere on the toasts holds every countdown, including a toast added meanwhile, and a hidden page holds them too. They carry on from where they stopped. Focus leaving while the pointer is still on the toasts no longer lets them run out.
- A toast updated while hovered now closes once the pointer leaves. It used to stay up for good.
- Alt+T moves focus to the toasts. Closing the focused toast from the keyboard moves focus to the next one, then back where it came from, instead of dropping it on the page.
- `update()` restarts the countdown only when `type` or `duration` changes, so a new title keeps the time already running. Updating a toast that has gone raises it again, as in the other three. A `"loading"` toast never dismisses itself, and one that never counts down reports `data-paused`.

In React, Vue and Svelte, `update()` now applies `actionProps`, so an update can add an action such as Undo. An update that leaves `actionProps` out keeps the toast's action.
