---
"@ui-organized/svelte": patch
---

TextArea: a value is now in the server-rendered markup. It was written as an attribute, which a `<textarea>` ignores, so the field was empty until the page hydrated.
