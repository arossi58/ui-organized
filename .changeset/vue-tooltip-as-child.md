---
"@ui-organized/vue": minor
---

Tooltip takes `as-child`, which makes the element in its slot the trigger instead of wrapping it in a button. Use it when the trigger is already a link or a button, which must not sit inside another, or when it should not take focus. Without it nothing changes.
