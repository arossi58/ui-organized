---
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

`Label` renders without a `Field`, as React's and Svelte's do: a plain `<label class="field__label">` that keeps its own `for` and `id`. In Vue it threw (`Cannot read properties of undefined (reading 'getLabelProps')`). Angular gains `UioLabel` (`<label uioLabel>`), the field label under React's standalone name, and `<label uioFieldLabel>` no longer needs a field either (it threw NG0201). Inside a field both are the field's label, as before.
