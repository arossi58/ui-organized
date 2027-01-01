---
"@ui-organized/react": minor
"@ui-organized/vue": minor
"@ui-organized/svelte": minor
---

`useLocale()` reads the locale the components format in: the nearest Ark `LocaleProvider`'s, or en-US without one. It sits beside `useDirection()`, and the charts use it to follow the provider (#396). React returns a string, Vue a computed ref and Svelte an accessor. Under a `DirectionProvider` with no locale of its own it is the locale that provider passes on, such as `en-Arab-US`, which formats as en-US does.
