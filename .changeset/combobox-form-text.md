---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Combobox no longer sends text that isn't one of its options (#325). When focus leaves the box, it shows the chosen option's label again, or empties when nothing is chosen. zag did this only while the list was open, so text left after Escape was sent as if it were an option; Angular never did it. With `multiple`, leaving the box empties its query and keeps the values.

A multiple Combobox now honours `required` and `disabled` in a form. Its values are hidden inputs, which the browser never validates and which were never disabled. So while nothing is chosen, a `required` one makes its text box required, and a disabled one sends nothing. `aria-required` stays on the box throughout. The rule is `comboboxTextOnLeave` in core.
