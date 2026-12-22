---
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
---

Tooltip no longer nests a Button inside a second `<button>` in Vue: when the slot renders a single element or component, that element is the trigger, as React's Tooltip does with a single child. Plain text, or more than one element, still goes inside the tooltip's own button. `as-child` still decides it outright either way, and now also takes `false`.

Svelte keeps its own button around `children`, since a snippet can't be inspected before it renders. A development build now warns when that button holds a Button, a link or anything else interactive, and the docs show passing it through `asChild` instead.
