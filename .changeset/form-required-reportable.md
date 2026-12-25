---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

`required` now blocks the submit of an empty RatingGroup, SignaturePad, TagsInput or Editable, and the browser can say why.

- An unrated RatingGroup submits an empty value instead of `-1` (`0` in Angular), so a server no longer reads it as a rating and `required` blocks it.
- An empty required SignaturePad blocks the submit. Its input was read-only, which leaves it out of validation.
- The hidden input of a RatingGroup, SignaturePad or TagsInput, and Editable's input while the preview shows, is now visually hidden instead of `hidden`. A blocked submit used to show no message, because the browser cannot focus a `hidden` input. It now focuses the input and shows its message, and the focus moves on to the part a person uses: the checked star, the pad, the tag field, or Editable's input, which opens for typing. The input stays out of the tab order and the accessibility tree.
