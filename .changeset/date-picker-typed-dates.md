---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Angular's DatePicker reads a typed date in its locale's order (#392). In en-GB, fr-FR and de-DE `03/04/2026` was saved as 4 March, and `21/05/2026` cleared the field. An ISO date such as `2026-04-03` is now the local day everywhere, where west of UTC it was saved as the day before. Text it cannot read keeps the date it had, as in the other three libraries.

Angular's DatePicker starts the week on the locale's first day, as the other three do (#397). It always started on Sunday: de-DE and en-GB now start on Monday, ar-EG and fa-IR on Saturday. Its weekend follows the locale too.

The DatePicker in all four libraries reads what its field shows (#398). React, Vue and Svelte saved 9999-01-01 for a pasted `2026-04-03` or `April 3, 2026`, and none of the four read Arabic or Persian digits. The field now shows Gregorian dates in every locale, in that locale's own order and digits, so fa-IR shows `۲۰۲۶/۰۴/۰۳` for 3 April 2026 and no longer the Persian calendar's `۱۴۰۵/۰۱/۱۴`. Without a `locale`, Angular's DatePicker now uses the app's `LOCALE_ID`, and the other three the nearest LocaleProvider's. `@ui-organized/core` exports the reader, `readTypedDate`, with `formatTypedDate`, `typedDatePlaceholder`, `pastedDateText`, `firstDayOfWeek` and `isWeekendDay`.
