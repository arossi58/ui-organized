---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/vue": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

NumberField in React, Vue and Svelte shows and submits the number you give it (#390). With a `format`, the value was read as if it had been typed in the field, so `0.25` in a percent field became 0.3%, and `1299.5` under a German `LocaleProvider` became 12995 (in French, nothing). The value is now written in the nearest Ark `LocaleProvider`'s locale and in the field's format, en-US without a provider. A parent that feeds each number back as `value` still leaves the text alone while someone types.

Angular's NumberField with a `format` now reads back the text it writes, in every language (#391). It wrote in the browser's language and read numbers by dropping everything but digits and `.`, so German, French, Arabic and Persian numbers and percent signs came back wrong, even untouched, and worse after each blur. It now follows Angular's `LOCALE_ID` instead of the browser's language (en-US unless your app provides one), and reads numbers with the same parser as the other three libraries. A percent field given 0.25 shows 25% and sends 0.25, and its steppers move by one percent, as the others do.
