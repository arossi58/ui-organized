---
"@ui-organized/vue": patch
---

Vue's `ContextMenuRadioGroup` now shows which item is chosen, and `v-model` hears a new choice (#378). It passed the group's value to Ark as `value`, which Ark's Vue component doesn't read, so every item showed as unchosen, at the start and after choosing one. It now passes `modelValue`, as `MenuRadioGroup` does.
