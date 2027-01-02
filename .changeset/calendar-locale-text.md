---
"@ui-organized/core": patch
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Calendar's text no longer depends on the reader's browser.

- **Calendar, DateInput and DateRangeInput now follow the LocaleProvider (en-US without one) instead of the browser's language (#396).** They used to write month names, weekday headings and each day's accessible name in the reader's own language, which a server can't know. A page rendered on an English server and opened in a German browser didn't match, so React threw the server's markup away and Vue reported a hydration mismatch. They now write in the nearest Ark `LocaleProvider`'s locale, or `en-US` without one. In Angular, they follow the app's `LOCALE_ID`, which is `en-US` unless the app provides one. A new `locale` prop (an input in Angular) sets it for one component, such as `locale="de-DE"`. DateTimeInput, which shares DateInput's calendar, takes it too. If your app relied on the browser's language, wrap it in a `LocaleProvider` or pass `locale`. The native date fields' own text still follows the browser.
- **Arabic weekday headings can be told apart (#395).** Each heading was the first two letters of the short weekday name, and every Arabic one starts with "ال", so all seven read the same. Where two letters don't tell the seven days apart, Calendar now uses the narrow names (ح ن ث ر خ ج س in Arabic), or the whole short names when those repeat too. English stays "Su Mo Tu We Th Fr Sa".
- **Calendar names Gregorian months in every locale (#399).** In Persian, Thai, and other locales with a calendar of their own, the heading and each day's accessible name used that calendar over a grid of Gregorian days: March 2026 read "اسفند 2026" in Persian. Everything Calendar writes is now Gregorian, in the locale's own language and digits, so it reads "مارس ۲۰۲۶". Core's `monthLabel` and `monthName` are Gregorian too, and core adds `dayLabel`, a day's full accessible name.
