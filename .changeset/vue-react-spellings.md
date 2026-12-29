---
"@ui-organized/vue-blocks": minor
"@ui-organized/vue": minor
---

Vue takes React's spellings where it used to drop them without a word:

- A block's multi-word slots answer to React's camelCase as well as to kebab-case: `#planActions` renders where `#plan-actions` does, and each block's slot types have both. In a development build a block warns, once, about a slot it doesn't have, and names the ones it does.
- Hero takes `badge` as a prop, a string or a component, as React's does. The `#badge` slot still takes its place.
- A multiple Select or Combobox takes its starting values as `defaultValue`, an array, as React's does. `defaultValues` still works, and wins.

IconProvider keeps `icon-style`: Vue reserves `style`, and it already warns about one.
