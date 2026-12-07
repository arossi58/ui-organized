---
"@ui-organized/svelte": patch
---

Collapsible: a trigger projected with `asChild` keeps its own class when the props are spread after it.

Written the usual Svelte way, `<button class="own-trigger" {...props()}>`, the button lost `own-trigger`. The trigger passed `class: undefined` along with the props when it was given no class, and the spread replaced the button's class with it.
