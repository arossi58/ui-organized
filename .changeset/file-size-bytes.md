---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

File sizes under a kilobyte read "70 B", not "70 byte".

The short unit name `Intl` gives for bytes is "byte" in English, whatever the number, so Attachment and FileUpload showed a 70-byte file as "70 byte" beside "1.54 kB" for a larger one. `formatFileSize` now writes the number and `B` below 1,000 bytes, and React's, Svelte's and Vue's FileUpload rows use it instead of Ark's own size text, which said the same. Angular already used `formatFileSize`.
