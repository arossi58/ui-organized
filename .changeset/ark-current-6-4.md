---
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Tested against the Ark UI a fresh install gets, and requires it: `@ark-ui/react` and `@ark-ui/vue` ^5.40.3, `@ark-ui/svelte` ^5.25.4 (zag 1.49.2). Angular renders what zag 1.49.2 renders:

- **ColorPicker:** the trigger is labelled by the label and itself (`aria-labelledby="<label> <trigger>"`), and the popup by the label, only when there is a label. A picker without one no longer points `aria-labelledby` at a label that isn't there.
- **Editable:** with `activationMode` `click` or `dblclick` the preview is a `role="button"` (named by its text, no `aria-label`), and Enter or Space starts an edit.
- **SignaturePad:** a read-only pad marks its root, control and clear button `data-readonly`, and its clear button does nothing.
