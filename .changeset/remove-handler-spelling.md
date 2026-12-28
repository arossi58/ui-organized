---
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Chip and Tag take React's remove handler in every library. In Vue a `@remove` listener now shows the remove button by itself, as `onRemove` does in React; `removable` still shows one with nothing listening. In Svelte both take `onRemove`, the casing of every other Svelte callback; `onremove` still works and is deprecated. Angular's Chip now reads its boolean inputs as bare attributes (`<span uioChip removable>`), as its Tag already did; before, a bare `removable` rendered no button.
