---
"@ui-organized/angular": patch
---

Calendar: choosing a preset no longer logs warning NG0956 in development.

To move to a preset's month, the calendar remounted its grid through a one-item `@for`, which is what NG0956 warns about. The grid is now told which day to show, and nothing is remounted.
