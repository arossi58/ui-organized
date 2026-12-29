---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/vue": minor
"@ui-organized/svelte": minor
"@ui-organized/angular": minor
---

NumberField, DatePicker, Combobox and TagsInput take a `formValue` prop, `"text" | "data"`, for what a form receives on submit. `"text"`, the default, is unchanged: the text the field shows. `"data"` sends the value itself:

- NumberField: the number, `1299.5` rather than `$1,299.50`, or an empty value for none.
- DatePicker: ISO dates, `2026-03-14` rather than `03/14/2026`. One entry for a single date, the start then the end for a range, and one per date in multiple mode.
- Combobox: the chosen option's value, `ca` rather than `Canada`, or an empty value for none. Multiple mode already sends one value per choice.
- TagsInput: one entry per tag, rather than one entry of `react, vue`.

`"data"` becomes the default in 7.0. The visible input keeps `required`, so an empty required field still blocks the submit.
