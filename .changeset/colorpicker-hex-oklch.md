---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

ColorPicker's `format` takes `hex` and `oklch` in Vue, Svelte and Angular, as it did in React. The trigger's text, every value change and the form value use the notation named, and the fields open on it. Angular's template no longer fails to compile with either.

Every library now takes an OKLCH `value` or `defaultValue`, its own output included: a controlled React picker, a Vue `v-model` and every Svelte and Angular picker hand that string back in, and parsing it threw. A hex value, which has no alpha, no longer resets the alpha the picker holds when it comes back in.
