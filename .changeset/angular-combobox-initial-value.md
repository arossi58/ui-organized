---
"@ui-organized/angular": patch
---

Combobox opens onto every option when it starts with a value, as React's, Vue's and Svelte's do. The label in the box filtered the list, so a combobox opened holding "Canada" listed Canada alone. The filter now follows changes to the box's text, as the other three follow Ark's `onInputValueChange`: typing filters, and so does a choice, so a combobox reopened after one still shows only the chosen option, as in all four.
