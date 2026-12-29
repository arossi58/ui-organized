---
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
---

A NumberField with a currency or other `format` can be typed into (#306). zag gives the formatted value as the box's starting text. zag-vue and zag-svelte pass it on as `value`, which Vue and Svelte wrote again on every key, so "2" became "$2.00" while it was being typed and the next digits landed after the decimals. The value is still formatted when focus leaves, as before.
