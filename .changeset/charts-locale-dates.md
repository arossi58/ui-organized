---
"@ui-organized/charts-core": patch
"@ui-organized/react-charts": patch
"@ui-organized/vue-charts": patch
"@ui-organized/svelte-charts": patch
"@ui-organized/angular-charts": patch
---

A reference given as a day, such as `value: "2026-03-10"` with `axis: "index"` on a date axis, now sits on that day everywhere (#394). It was read as midnight UTC, so west of UTC, in the Americas for example, the line was drawn a day early and the table listed the day before. A day on its own is now that day's local midnight, as a `Date` made from its parts is and as the charts already read dates in their data. Text that is not a date is listed as given instead of throwing.

Charts now format every number and date in the nearest LocaleProvider's locale, or en-US without one, instead of the browser's language (#396). Angular charts use the app's `LOCALE_ID`, which is en-US unless the app provides one. The `locale` prop still wins over both. A page rendered on a server in one language and opened in a browser in another rendered different text on each, so React and Vue charts failed to hydrate. React, Vue and Svelte read the provider through the new `useLocale` from `@ui-organized/react`, `@ui-organized/vue` and `@ui-organized/svelte`, so those charts now need 6.6.0 or later of their library. Under a `DirectionProvider` with no locale of its own, charts format as en-US does. charts-core exports `CHART_LOCALE` and `chartLocale(locale)`.
